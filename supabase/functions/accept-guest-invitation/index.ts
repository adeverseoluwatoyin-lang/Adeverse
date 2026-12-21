import { createClient } from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const appUrl = Deno.env.get("APP_BASE_URL")?.replace(/\/+$/, "");

const corsHeaders = {
  "Access-Control-Allow-Origin": appUrl ?? "null",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!supabaseUrl || !anonKey || !serviceKey || !appUrl) {
    return json({ error: "Invitation acceptance service is not configured." }, 503);
  }

  const origin = req.headers.get("Origin");
  if (origin && origin !== appUrl) return json({ error: "Origin not allowed." }, 403);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Sign in with the invited email first." }, 401);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "Your session is invalid. Sign in again." }, 401);

    const body = await req.json().catch(() => null);
    const token = body?.token;
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
      return json({ error: "The invitation link is invalid." }, 400);
    }

    const tokenHash = await sha256(token);
    const { data, error } = await admin.rpc("redeem_adeverse_guest_invitation", {
      p_token_hash: tokenHash,
      p_guest_user_id: authData.user.id,
    });

    if (error) {
      console.error("Invitation redemption RPC failed:", error);
      return json({ error: "The invitation could not be processed. Please contact the ADEVERSE owner." }, 500);
    }
    if (!data?.success) return json({ error: data?.error ?? "This invitation could not be accepted." }, 400);

    return json({
      success: true,
      access_level: data.access_level,
      message: "Invitation accepted. Your guest grant is active; only departments with explicit guest access policies will be available.",
    });
  } catch (error) {
    console.error("Guest invitation acceptance failed:", error);
    return json({ error: "Unexpected invitation acceptance error." }, 500);
  }
});
