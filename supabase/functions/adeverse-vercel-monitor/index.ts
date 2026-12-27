import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://adeverse-git-main-adeverse.vercel.app",
  "https://adeverse-8blmugf37-adeverse.vercel.app",
  "https://adeverse.vercel.app",
]);
const isAllowedOrigin = (origin: string | null) => {
  if (!origin) return false;
  if (allowedOrigins.has(origin)) return true;
  try {
    const url = new URL(origin);
    // Permit ADEVERSE Vercel preview/production aliases only; authentication and founder checks still apply.
    return url.protocol === "https:" && url.hostname.endsWith(".vercel.app") &&
      (url.hostname === "adeverse.vercel.app" || url.hostname.startsWith("adeverse-") || url.hostname.startsWith("adeverse."));
  } catch { return false; }
};
const corsHeaders = (origin: string | null) => ({
  ...(isAllowedOrigin(origin) ? { "Access-Control-Allow-Origin": origin! } : {}),
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const vercelToken = Deno.env.get("VERCEL_TOKEN");
  const projectId = Deno.env.get("VERCEL_PROJECT_ID");
  const teamId = Deno.env.get("VERCEL_TEAM_ID");
  if (!supabaseUrl || !anonKey || !serviceKey || !vercelToken || !projectId) {
    return json({ error: "Vercel monitoring is not configured. Add VERCEL_TOKEN and VERCEL_PROJECT_ID to Supabase Edge Function secrets." }, 503, origin);
  }

  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Sign in required." }, 401, origin);
  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authorization } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: "Your ADEVERSE session is invalid." }, 401, origin);

  const admin = createClient(supabaseUrl, serviceKey);
  const { data: access, error: accessError } = await admin.from("app_access").select("role").eq("user_id", user.id).maybeSingle();
  if (accessError || access?.role !== "owner") return json({ error: "Founder authorisation required." }, 403, origin);

  try {
    const params = new URLSearchParams({ projectId, limit: "10" });
    if (teamId) params.set("teamId", teamId);
    const response = await fetch("https://api.vercel.com/v6/deployments?" + params.toString(), {
      headers: { Authorization: "Bearer " + vercelToken, Accept: "application/json" },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error?.message || payload.message || "Vercel API returned HTTP " + response.status);

    const deployments = (payload.deployments ?? []).map((item: any) => ({
      id: item.uid ?? item.id,
      name: item.name,
      url: item.url ? "https://" + item.url : null,
      state: item.readyState ?? item.state ?? "UNKNOWN",
      target: item.target ?? null,
      created_at: item.createdAt ? new Date(item.createdAt).toISOString() : null,
      meta: {
        commit_sha: item.meta?.githubCommitSha ?? null,
        commit_message: item.meta?.githubCommitMessage ?? null,
        branch: item.meta?.githubCommitRef ?? null,
      },
    }));
    await admin.from("backend_hq_github_audit").insert({
      owner_id: user.id,
      action: "vercel-list-deployments",
      outcome: "success",
      details: { deployment_count: deployments.length, project_id: projectId },
    });
    return json({ configured: true, deployments }, 200, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Vercel monitoring failed.";
    await admin.from("backend_hq_github_audit").insert({
      owner_id: user.id, action: "vercel-list-deployments", outcome: "failed", details: { message },
    });
    return json({ error: message }, 502, origin);
  }
});
