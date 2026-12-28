import { createClient } from "npm:@supabase/supabase-js@2";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "npm:@simplewebauthn/server@13.1.1";

const allowedOrigins = new Set([
  "https://adeverse.vercel.app",
  "https://adeverse-git-main-adeverse.vercel.app",
  "https://adeverse-8blmugf37-adeverse.vercel.app",
]);
function isAllowedOrigin(origin: string) {
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" && !parsed.port && !parsed.username && !parsed.password &&
      (allowedOrigins.has(origin) || /^adeverse-[a-z0-9-]+-adeverse\.vercel\.app$/.test(parsed.hostname));
  } catch { return false; }
}
function corsFor(origin: string) {
  return {
    ...(isAllowedOrigin(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}
const json = (body: unknown, origin: string, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsFor(origin), "Content-Type": "application/json" } });

function decodeBase64(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

function encodeBase64Url(value: Uint8Array) {
  return btoa(String.fromCharCode(...value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function findUserByEmail(admin: ReturnType<typeof createClient>, email: string) {
  // Supabase Auth listUsers is paginated; do not silently ignore accounts after page one.
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const match = data.users.find((candidate) => (candidate.email ?? "").toLowerCase() === email);
    if (match) return match;
    if (data.users.length < 1000) return null;
  }
  return null;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsFor(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, origin, 405);
  if (!isAllowedOrigin(origin)) return json({ error: "A valid ADEVERSE origin is required." }, origin, 403);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const parsedOrigin = new URL(origin);
  const rpID = parsedOrigin.hostname;
  let body: { action?: string; response?: any; deviceName?: string; email?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, origin, 400); }

  const admin = createClient(url, serviceKey);
  const genericLoginError = "Passkey sign-in could not be completed. Check the email, confirm that this device is enrolled, or use password sign-in.";

  // Unauthenticated passkey sign-in: the signed assertion, not an existing session, proves device possession.
  if (body.action === "authentication-options") {
    const email = (body.email ?? "").trim().toLowerCase();
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: genericLoginError }, origin, 400);
    let user;
    try { user = await findUserByEmail(admin, email); }
    catch { return json({ error: "Authentication service is temporarily unavailable." }, origin, 503); }
    if (!user) return json({ error: genericLoginError }, origin, 400);
    const { data: credentials, error: credentialError } = await admin.from("adeverse_face_credentials")
      .select("credential_id, transports").eq("owner_id", user.id);
    if (credentialError || !credentials?.length) return json({ error: genericLoginError }, origin, 400);

    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials: credentials.map((item) => ({ id: item.credential_id, transports: item.transports })),
      userVerification: "required",
      timeout: 60000,
    });
    await admin.from("adeverse_face_challenges").delete().eq("owner_id", user.id);
    const { error: saveError } = await admin.from("adeverse_face_challenges").insert({
      owner_id: user.id,
      challenge: options.challenge,
      expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    });
    if (saveError) return json({ error: "Could not start secure passkey verification." }, origin, 500);
    return json({ options }, origin);
  }

  if (body.action === "authentication-verify") {
    const email = (body.email ?? "").trim().toLowerCase();
    const assertion = body.response;
    if (!email || !assertion?.id) return json({ error: genericLoginError }, origin, 400);
    const { data: usersData, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (usersError) return json({ error: "Authentication service is temporarily unavailable." }, origin, 503);
    const user = usersData.users.find((candidate) => (candidate.email ?? "").toLowerCase() === email);
    if (!user) return json({ error: genericLoginError }, origin, 400);

    const { data: challengeRow } = await admin.from("adeverse_face_challenges")
      .select("id, challenge, expires_at").eq("owner_id", user.id)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!challengeRow || new Date(challengeRow.expires_at).getTime() < Date.now()) return json({ error: genericLoginError }, origin, 400);

    const { data: passkey, error: passkeyError } = await admin.from("adeverse_face_credentials")
      .select("id, credential_id, public_key, sign_count, transports")
      .eq("owner_id", user.id).eq("credential_id", assertion.id).maybeSingle();
    if (passkeyError || !passkey) return json({ error: genericLoginError }, origin, 400);

    // Atomically consume the challenge before verification so it cannot be replayed.
    const { data: consumedChallenge, error: consumeError } = await admin.from("adeverse_face_challenges")
      .delete().eq("id", challengeRow.id).select("id").maybeSingle();
    if (consumeError || !consumedChallenge) return json({ error: genericLoginError }, origin, 400);

    let verification;
    try {
      verification = await verifyAuthenticationResponse({
        response: assertion,
        expectedChallenge: challengeRow.challenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        requireUserVerification: true,
        credential: {
          id: passkey.credential_id,
          publicKey: decodeBase64(passkey.public_key),
          counter: Number(passkey.sign_count),
          transports: passkey.transports,
        },
      });
    } catch {
      return json({ error: genericLoginError }, origin, 400);
    }
    if (!verification.verified || !verification.authenticationInfo.userVerified) return json({ error: genericLoginError }, origin, 400);

    await admin.from("adeverse_face_credentials").update({
      sign_count: verification.authenticationInfo.newCounter,
      last_used_at: new Date().toISOString(),
    }).eq("id", passkey.id);

    // Exchange the verified passkey for a one-time Supabase magic-link token.
    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
    });
    const tokenHash = linkData?.properties?.hashed_token;
    if (linkError || !tokenHash) return json({ error: "Passkey verified, but secure session creation failed. Use password sign-in." }, origin, 503);
    return json({ verified: true, token_hash: tokenHash }, origin);
  }

  // Enrollment and credential management require an existing authenticated owner session.
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Sign in before managing Face Unlock." }, origin, 401);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) return json({ error: "Your ADEVERSE session is invalid. Sign in again." }, origin, 401);

  if (body.action === "registration-options") {
    const { data: existing, error } = await admin.from("adeverse_face_credentials")
      .select("credential_id, transports").eq("owner_id", user.id);
    if (error) return json({ error: error.message }, origin, 500);
    const options = await generateRegistrationOptions({
      rpName: "ADEVERSE",
      rpID,
      userID: new TextEncoder().encode(user.id),
      userName: user.email ?? user.id,
      userDisplayName: "ADEVERSE Owner",
      attestationType: "none",
      authenticatorSelection: { residentKey: "preferred", userVerification: "required" },
      excludeCredentials: (existing ?? []).map((item) => ({ id: item.credential_id, transports: item.transports })),
      timeout: 60000,
    });
    await admin.from("adeverse_face_challenges").delete().eq("owner_id", user.id);
    const { error: saveError } = await admin.from("adeverse_face_challenges").insert({
      owner_id: user.id, challenge: options.challenge,
      expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    });
    if (saveError) return json({ error: saveError.message }, origin, 500);
    return json({ options });
  }

  if (body.action === "registration-verify") {
    if (!body.response) return json({ error: "Missing authenticator response." }, origin, 400);
    const { data: challengeRow, error: challengeError } = await admin.from("adeverse_face_challenges")
      .select("id, challenge, expires_at").eq("owner_id", user.id)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (challengeError || !challengeRow || new Date(challengeRow.expires_at).getTime() < Date.now()) {
      return json({ error: "The enrollment request expired. Start again." }, origin, 400);
    }
    // Consume enrollment challenges once, including failed attempts.
    const { data: consumedChallenge, error: consumeError } = await admin.from("adeverse_face_challenges")
      .delete().eq("id", challengeRow.id).select("id").maybeSingle();
    if (consumeError || !consumedChallenge) return json({ error: "The enrollment request has already been used. Start again." }, origin, 400);

    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response: body.response, expectedChallenge: challengeRow.challenge,
        expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
      });
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Face Unlock verification failed." }, origin, 400);
    }
    if (!verification.verified || !verification.registrationInfo) return json({ error: "The device could not verify this credential." }, origin, 400);
    const info = verification.registrationInfo;
    const credential = info.credential;
    const publicKey = btoa(String.fromCharCode(...credential.publicKey));
    const { error: insertError } = await admin.from("adeverse_face_credentials").insert({
      owner_id: user.id, credential_id: credential.id, public_key: publicKey,
      sign_count: credential.counter, transports: body.response.response?.transports ?? [],
      device_name: (body.deviceName ?? "This device").slice(0, 80),
      device_type: info.credentialDeviceType, backed_up: info.credentialBackedUp,
    });
    if (insertError) return json({ error: insertError.message }, origin, 500);
    return json({ verified: true }, origin);
  }

  return json({ error: "Unsupported Face Unlock action." }, origin, 400);
});
