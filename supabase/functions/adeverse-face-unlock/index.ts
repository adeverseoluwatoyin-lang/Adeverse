import { createClient } from "npm:@supabase/supabase-js@2";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "npm:@simplewebauthn/server@13.1.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function decodeBase64(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

function encodeBase64Url(value: Uint8Array) {
  return btoa(String.fromCharCode(...value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const origin = req.headers.get("origin") ?? "";
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
    if (parsedOrigin.protocol !== "https:" && parsedOrigin.hostname !== "localhost") throw new Error("HTTPS required");
  } catch {
    return json({ error: "A valid secure ADEVERSE origin is required." }, 400);
  }
  const rpID = parsedOrigin.hostname;
  let body: { action?: string; response?: any; deviceName?: string; email?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }

  const admin = createClient(url, serviceKey);
  const genericLoginError = "Passkey sign-in could not be completed. Check the email, confirm that this device is enrolled, or use password sign-in.";

  // Unauthenticated passkey sign-in: the signed assertion, not an existing session, proves device possession.
  if (body.action === "authentication-options") {
    const email = (body.email ?? "").trim().toLowerCase();
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: genericLoginError }, 400);
    const { data: usersData, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (usersError) return json({ error: "Authentication service is temporarily unavailable." }, 503);
    const user = usersData.users.find((candidate) => (candidate.email ?? "").toLowerCase() === email);
    if (!user) return json({ error: genericLoginError }, 400);
    const { data: credentials, error: credentialError } = await admin.from("adeverse_face_credentials")
      .select("credential_id, transports").eq("owner_id", user.id);
    if (credentialError || !credentials?.length) return json({ error: genericLoginError }, 400);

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
    if (saveError) return json({ error: "Could not start secure passkey verification." }, 500);
    return json({ options });
  }

  if (body.action === "authentication-verify") {
    const email = (body.email ?? "").trim().toLowerCase();
    const assertion = body.response;
    if (!email || !assertion?.id) return json({ error: genericLoginError }, 400);
    const { data: usersData, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (usersError) return json({ error: "Authentication service is temporarily unavailable." }, 503);
    const user = usersData.users.find((candidate) => (candidate.email ?? "").toLowerCase() === email);
    if (!user) return json({ error: genericLoginError }, 400);

    const { data: challengeRow } = await admin.from("adeverse_face_challenges")
      .select("id, challenge, expires_at").eq("owner_id", user.id)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!challengeRow || new Date(challengeRow.expires_at).getTime() < Date.now()) return json({ error: genericLoginError }, 400);

    const { data: passkey, error: passkeyError } = await admin.from("adeverse_face_credentials")
      .select("id, credential_id, public_key, sign_count, transports")
      .eq("owner_id", user.id).eq("credential_id", assertion.id).maybeSingle();
    if (passkeyError || !passkey) return json({ error: genericLoginError }, 400);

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
      return json({ error: genericLoginError }, 400);
    }
    if (!verification.verified || !verification.authenticationInfo.userVerified) return json({ error: genericLoginError }, 400);

    await admin.from("adeverse_face_credentials").update({
      sign_count: verification.authenticationInfo.newCounter,
      last_used_at: new Date().toISOString(),
    }).eq("id", passkey.id);
    await admin.from("adeverse_face_challenges").delete().eq("id", challengeRow.id);

    // Exchange the verified passkey for a one-time Supabase magic-link token.
    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
    });
    const tokenHash = linkData?.properties?.hashed_token;
    if (linkError || !tokenHash) return json({ error: "Passkey verified, but secure session creation failed. Use password sign-in." }, 503);
    return json({ verified: true, token_hash: tokenHash });
  }

  // Enrollment and credential management require an existing authenticated owner session.
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Sign in before managing Face Unlock." }, 401);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) return json({ error: "Your ADEVERSE session is invalid. Sign in again." }, 401);

  if (body.action === "registration-options") {
    const { data: existing, error } = await admin.from("adeverse_face_credentials")
      .select("credential_id, transports").eq("owner_id", user.id);
    if (error) return json({ error: error.message }, 500);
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
    if (saveError) return json({ error: saveError.message }, 500);
    return json({ options });
  }

  if (body.action === "registration-verify") {
    if (!body.response) return json({ error: "Missing authenticator response." }, 400);
    const { data: challengeRow, error: challengeError } = await admin.from("adeverse_face_challenges")
      .select("id, challenge, expires_at").eq("owner_id", user.id)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (challengeError || !challengeRow || new Date(challengeRow.expires_at).getTime() < Date.now()) {
      return json({ error: "The enrollment request expired. Start again." }, 400);
    }
    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response: body.response, expectedChallenge: challengeRow.challenge,
        expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
      });
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Face Unlock verification failed." }, 400);
    }
    if (!verification.verified || !verification.registrationInfo) return json({ error: "The device could not verify this credential." }, 400);
    const info = verification.registrationInfo;
    const credential = info.credential;
    const publicKey = btoa(String.fromCharCode(...credential.publicKey));
    const { error: insertError } = await admin.from("adeverse_face_credentials").insert({
      owner_id: user.id, credential_id: credential.id, public_key: publicKey,
      sign_count: credential.counter, transports: body.response.response?.transports ?? [],
      device_name: (body.deviceName ?? "This device").slice(0, 80),
      device_type: info.credentialDeviceType, backed_up: info.credentialBackedUp,
    });
    await admin.from("adeverse_face_challenges").delete().eq("id", challengeRow.id);
    if (insertError) return json({ error: insertError.message }, 500);
    return json({ verified: true });
  }

  return json({ error: "Unsupported Face Unlock action." }, 400);
});
