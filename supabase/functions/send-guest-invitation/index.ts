import { createClient } from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const resendKey = Deno.env.get("RESEND_API_KEY");
const fromEmail = Deno.env.get("RESEND_FROM_EMAIL");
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

function makeToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  if (!supabaseUrl || !anonKey || !serviceKey || !resendKey || !fromEmail || !appUrl) {
    return json({ error: "Invitation email service is not configured." }, 503);
  }

  const origin = req.headers.get("Origin");
  if (origin && origin !== appUrl) return json({ error: "Origin not allowed." }, 403);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Sign-in required." }, 401);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "Invalid session." }, 401);

    const ownerId = authData.user.id;
    const { data: owner, error: ownerError } = await admin
      .from("app_access")
      .select("user_id")
      .eq("user_id", ownerId)
      .eq("role", "owner")
      .maybeSingle();

    if (ownerError || !owner) return json({ error: "Founder permission required." }, 403);

    const body = await req.json().catch(() => null);
    const invitationId = body?.invitation_id;
    if (typeof invitationId !== "string" || !/^[0-9a-f-]{36}$/i.test(invitationId)) {
      return json({ error: "A valid invitation_id is required." }, 400);
    }

    const { data: invitation, error: inviteError } = await admin
      .from("guest_invitations")
      .select("id, invited_email, access_level, allowed_departments, expires_at, status, created_by")
      .eq("id", invitationId)
      .eq("created_by", ownerId)
      .maybeSingle();

    if (inviteError || !invitation) return json({ error: "Invitation not found." }, 404);
    if (invitation.status !== "draft") return json({ error: "Only draft invitations can be sent." }, 409);
    if (new Date(invitation.expires_at).getTime() <= Date.now()) {
      return json({ error: "This invitation has expired." }, 400);
    }
    if (!Array.isArray(invitation.allowed_departments) || invitation.allowed_departments.length === 0) {
      return json({ error: "Select at least one department before sending." }, 400);
    }

    const token = makeToken();
    const tokenHash = await sha256(token);
    const { error: tokenError } = await admin.from("guest_invitation_tokens").insert({
      invitation_id: invitation.id,
      token_hash: tokenHash,
      expires_at: invitation.expires_at,
    });
    if (tokenError) return json({ error: "Could not create a unique invitation token." }, 409);

    const link = `${appUrl}/accept-invitation?token=${encodeURIComponent(token)}`;
    const safeLevel = String(invitation.access_level).replaceAll("_", " ");
    const html = `<!doctype html><html><body style="margin:0;padding:32px;background:#f2f5fa;font-family:Arial,sans-serif;color:#172033"><main style="max-width:580px;margin:auto;background:#fff;border-radius:16px;overflow:hidden"><header style="background:#101b32;padding:32px;text-align:center;color:#fff"><h1 style="letter-spacing:3px;margin:0">ADEVERSE</h1><p style="color:#c6d3e8">THE WORLD WITHIN YOUR WORLD</p></header><section style="padding:32px"><h2>You've been invited!</h2><p>You have received a personal invitation to explore ADEVERSE.</p><p><strong>Access level:</strong> ${safeLevel}</p><p><strong>Expires:</strong> ${new Date(invitation.expires_at).toLocaleDateString("en-GB")}</p><p>Accept your invitation using the secure button below.</p><p style="text-align:center;margin:32px 0"><a href="${link}" style="display:inline-block;background:#287bff;color:#fff;padding:15px 26px;border-radius:9px;text-decoration:none;font-weight:bold">ACCEPT INVITATION</a></p><p style="font-size:12px;color:#667085">This invitation is personal. If you were not expecting it, you can ignore this email.</p></section><footer style="padding:18px;text-align:center;background:#f5f7fb;color:#667085;font-size:12px">ADEVERSE · ONE LIFE. MANY EXPERIENCES. UNLIMITED POSSIBILITIES.</footer></main></body></html>`;

    const mailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: fromEmail,
        to: [invitation.invited_email],
        subject: "You're Invited to Explore ADEVERSE!",
        html,
      }),
    });

    if (!mailResponse.ok) {
      const providerStatus = mailResponse.status;
      await admin.from("guest_invitation_tokens").delete().eq("invitation_id", invitation.id);
      await admin.from("guest_invitation_events").insert({
        invitation_id: invitation.id,
        event_type: "delivery_failed",
        actor_user_id: ownerId,
        event_details: { provider: "Resend", provider_status: providerStatus },
      });
      console.error("Email provider rejected request:", await mailResponse.text());
      return json({ error: "Email delivery failed. The invitation remains a draft." }, 502);
    }

    const mailResult = await mailResponse.json();
    const { error: updateError } = await admin
      .from("guest_invitations")
      .update({ status: "sent" })
      .eq("id", invitation.id)
      .eq("status", "draft");

    if (updateError) {
      console.error("Email submitted but invitation status update failed:", updateError);
      return json({ error: "Email submitted, but invitation status needs administrator review." }, 500);
    }

    await admin.from("guest_invitation_events").insert({
      invitation_id: invitation.id,
      event_type: "sent",
      actor_user_id: ownerId,
      event_details: { provider: "Resend", provider_email_id: mailResult.id ?? null },
    });

    return json({ success: true, email: invitation.invited_email, message: "Invitation email submitted to Resend." });
  } catch (error) {
    console.error("Guest invitation failure:", error);
    return json({ error: "Unexpected invitation service error." }, 500);
  }
});
