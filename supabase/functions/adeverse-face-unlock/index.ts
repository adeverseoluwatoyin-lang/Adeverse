import { createClient } from "npm:@supabase/supabase-js@2";
import { generateRegistrationOptions, verifyRegistrationResponse } from "npm:@simplewebauthn/server@13.1.1";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "https://adeverse.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Sign in before managing Face Unlock." }, 401);

  const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) return json({ error: "Your ADEVERSE session is invalid. Sign in again." }, 401);

  const admin = createClient(url, serviceKey);
  const origin = req.headers.get("origin") ?? "";
  let body: { action?: string; response?: any; deviceName?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }

  if (body.action === "registration-options") {
    const { data: existing, error } = await admin.from("adeverse_face_credentials")
      .select("credential_id, transports").eq("owner_id", user.id);
    if (error) return json({ error: error.message }, 500);

    const rpID = new URL(origin).hostname;
    const options = await generateRegistrationOptions({
      rpName: "ADEVERSE",
      rpID,
      userID: new TextEncoder().encode(user.id),
      userName: user.email ?? user.id,
      userDisplayName: "ADEVERSE Owner",
      attestationType: "none",
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "required",
      },
      excludeCredentials: (existing ?? []).map((item) => ({
        id: item.credential_id,
        transports: item.transports,
      })),
      timeout: 60000,
    });

    await admin.from("adeverse_face_challenges").delete().eq("owner_id", user.id);
    const { error: saveError } = await admin.from("adeverse_face_challenges").insert({
      owner_id: user.id,
      challenge: options.challenge,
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
        response: body.response,
        expectedChallenge: challengeRow.challenge,
        expectedOrigin: origin,
        expectedRPID: new URL(origin).hostname,
        requireUserVerification: true,
      });
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Face Unlock verification failed." }, 400);
    }
    if (!verification.verified || !verification.registrationInfo) {
      return json({ error: "The device could not verify this credential." }, 400);
    }

    const info = verification.registrationInfo;
    const credential = info.credential;
    const publicKey = btoa(String.fromCharCode(...credential.publicKey));
    const { error: insertError } = await admin.from("adeverse_face_credentials").insert({
      owner_id: user.id,
      credential_id: credential.id,
      public_key: publicKey,
      sign_count: credential.counter,
      transports: body.response.response?.transports ?? [],
      device_name: (body.deviceName ?? "This device").slice(0, 80),
      device_type: info.credentialDeviceType,
      backed_up: info.credentialBackedUp,
    });
    await admin.from("adeverse_face_challenges").delete().eq("id", challengeRow.id);
    if (insertError) return json({ error: insertError.message }, 500);
    return json({ verified: true });
  }

  return json({ error: "Unsupported Face Unlock action." }, 400);
});
