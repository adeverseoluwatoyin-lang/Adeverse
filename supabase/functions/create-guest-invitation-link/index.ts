import { createClient } from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const appUrl = (Deno.env.get("APP_BASE_URL") || "https://adeverse.vercel.app").replace(/\/+$/, "");

const corsHeaders = {
  "Access-Control-Allow-Origin": appUrl,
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

function makeToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Invitation service is not configured." }, 503);

  const origin = req.headers.get("Origin");
  if (origin && origin !== appUrl) return json({ error: "Origin not allowed." }, 403);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Founder sign-in required." }, 401);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: auth, error: authError } = await userClient.auth.getUser();
    if (authError || !auth.user) return json({ error: "Your session is invalid. Sign in again." }, 401);

    const { data: owner, error: ownerError } = await admin.from("app_access")
      .select("user_id").eq("user_id", auth.user.id).eq("role", "owner").maybeSingle();
    if (ownerError || !owner) return json({ error: "Founder permission required." }, 403);

    const body = await req.json().catch(() => null);
    const invitationId = body?.invitation_id;
    if (typeof invitationId !== "string" || !/^[0-9a-f-]{36}$/i.test(invitationId)) {
      return json({ error: "A valid invitation_id is required." }, 400);
    }

    const { data: invitation, error: inviteError } = await admin.from("guest_invitations")
      .select("id, invited_email, allowed_departments, expires_at, status, created_by")
      .eq("id", invitationId).eq("created_by", auth.user.id).maybeSingle();
    if (inviteError || !invitation) return json({ error: "Invitation not found." }, 404);
    if (invitation.status !== "draft") return json({ error: "A link can only be generated for a draft invitation. Revoke it and create a new invitation if you need another link." }, 409);
    if (new Date(invitation.expires_at).getTime() <= Date.now()) return json({ error: "This invitation has expired. Create a new invitation." }, 400);
    if (!Array.isArray(invitation.allowed_departments) || invitation.allowed_departments.length === 0) {
      return json({ error: "Select at least one department before generating a link." }, 400);
    }

    const token = makeToken();
    const tokenHash = await sha256(token);
    const { error: tokenError } = await admin.from("guest_invitation_tokens").insert({
      invitation_id: invitation.id,
      token_hash: tokenHash,
      expires_at: invitation.expires_at,
    });
    if (tokenError) {
      console.error("Invitation token insert failed:", tokenError);
      return json({ error: "Could not create a secure invitation token. Check that Guest Network migrations 006 and 007 are applied." }, 409);
    }

    const { error: updateError } = await admin.from("guest_invitations")
      .update({ status: "sent" }).eq("id", invitation.id).eq("status", "draft");
    if (updateError) {
      await admin.from("guest_invitation_tokens").delete().eq("invitation_id", invitation.id);
      console.error("Invitation status update failed:", updateError);
      return json({ error: "Could not activate this invitation link." }, 500);
    }

    await admin.from("guest_invitation_events").insert({
      invitation_id: invitation.id,
      event_type: "sent",
      actor_user_id: auth.user.id,
      event_details: { delivery: "manual_share", channel: "shareable_link" },
    });

    const link = `${appUrl}/accept-invitation?token=${encodeURIComponent(token)}`;
    return json({
      success: true,
      invitation_link: link,
      expires_at: invitation.expires_at,
      invited_email: invitation.invited_email,
      message: "Secure invitation link generated. Share it privately with the invited person.",
    });
  } catch (error) {
    console.error("Invitation link generation failed:", error);
    return json({ error: "Unexpected invitation service error." }, 500);
  }
});
