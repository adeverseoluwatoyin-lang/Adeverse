// Supabase Edge Function: software-office-gateway
// Configure GITHUB_TOKEN, VERCEL_TOKEN, OPENROUTER_API_KEY, GROQ_API_KEY and
// SOFTWARE_OFFICE_OWNER_USER_ID as Edge Function secrets. Optional model overrides: OPENROUTER_MODEL, GROQ_MODEL.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { runAIProvider } from "./ai-provider-router.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization") || "";
  const jwt = authHeader.replace(/^Bearer\s+/i, "");
  if (!jwt) return reply({ error: "Sign in is required." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false },
  });
  const { data: { user }, error } = await supabase.auth.getUser(jwt);
  if (error || !user) return reply({ error: "Your session is invalid. Sign in again." }, 401);

  const ownerId = Deno.env.get("SOFTWARE_OFFICE_OWNER_USER_ID");
  const isOwner = user.app_metadata?.role === "owner" ||
    user.app_metadata?.role === "admin" || (ownerId && user.id === ownerId);
  if (!isOwner) return reply({ error: "You are not authorised to use the founder's Software Development Office." }, 403);

  let input: { action?: string; repository?: string; vercelProjectId?: string; workflowFile?: string; ref?: string; prompt?: string; history?: Array<{role:string;content:string}> };
  try { input = await req.json(); } catch { return reply({ error: "Invalid JSON request." }, 400); }

  if (input.action === "github_repository") {
    const token = Deno.env.get("GITHUB_TOKEN");
    if (!token) return reply({ error: "GitHub is not configured. Add GITHUB_TOKEN to Supabase Edge Function secrets." }, 503);
    const repository = (input.repository || "").trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) return reply({ error: "Enter a valid owner/repository value." }, 400);
    const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    const [repoRes, commitsRes, branchesRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${repository}`, { headers }),
      fetch(`https://api.github.com/repos/${repository}/commits?per_page=8`, { headers }),
      fetch(`https://api.github.com/repos/${repository}/branches?per_page=20`, { headers }),
    ]);
    if (!repoRes.ok) return reply({ error: `GitHub repository lookup failed (${repoRes.status}). Check repository access and token permissions.` }, repoRes.status);
    const [repoData, commits, branches] = await Promise.all([
      repoRes.json(), commitsRes.ok ? commitsRes.json() : [], branchesRes.ok ? branchesRes.json() : [],
    ]);
    return reply({
      repository: { full_name: repoData.full_name, description: repoData.description, private: repoData.private, default_branch: repoData.default_branch, html_url: repoData.html_url, updated_at: repoData.updated_at, language: repoData.language, stars: repoData.stargazers_count },
      commits: commits.map((c: any) => ({ sha: c.sha, message: c.commit?.message, author: c.commit?.author?.name, date: c.commit?.author?.date, url: c.html_url })),
      branches: branches.map((b: any) => ({ name: b.name, protected: b.protected })),
      checked_at: new Date().toISOString(),
    });
  }

  if (input.action === "github_build_status" || input.action === "github_dispatch_build") {
    const token = Deno.env.get("GITHUB_TOKEN");
    if (!token) return reply({ error: "GitHub is not configured. Add GITHUB_TOKEN to Supabase Edge Function secrets." }, 503);
    const repository = (input.repository || "").trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) return reply({ error: "Enter a valid owner/repository value." }, 400);
    const workflowFile = (input.workflowFile || "build.yml").trim();
    if (!/^[\w.-]+$/.test(workflowFile)) return reply({ error: "Invalid workflow file name." }, 400);
    const headers = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    const endpoint = "https://api.github.com/repos/" + repository + "/actions/workflows/" + encodeURIComponent(workflowFile);
    if (input.action === "github_dispatch_build") {
      const dispatch = await fetch(endpoint + "/dispatches", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ ref: input.ref || "main" }) });
      if (!dispatch.ok) { const details = await dispatch.json().catch(() => ({})); return reply({ error: details.message || "GitHub could not dispatch the workflow (" + dispatch.status + "). Ensure workflow_dispatch is enabled and GITHUB_TOKEN has Actions write permission." }, dispatch.status); }
      return reply({ queued: true, workflow: workflowFile, ref: input.ref || "main", message: "Build workflow successfully dispatched. Refresh build status in a few seconds." });
    }
    const response = await fetch(endpoint + "/runs?per_page=8", { headers });
    const data = await response.json();
    if (!response.ok) return reply({ error: data.message || "GitHub build lookup failed (" + response.status + ")." }, response.status);
    return reply({ runs: (data.workflow_runs || []).map((run: any) => ({ id: run.id, name: run.name, status: run.status, conclusion: run.conclusion, event: run.event, head_branch: run.head_branch, head_sha: run.head_sha, created_at: run.created_at, html_url: run.html_url })), checked_at: new Date().toISOString() });
  }
  if (input.action === "vercel_deployments") {
    const token = Deno.env.get("VERCEL_TOKEN");
    const projectId = (input.vercelProjectId || "").trim();
    if (!token) return reply({ error: "Vercel is not configured. Add VERCEL_TOKEN to Supabase Edge Function secrets." }, 503);
    if (!projectId) return reply({ error: "Add the Vercel Project ID to this project record first." }, 400);
    const teamId = Deno.env.get("VERCEL_TEAM_ID");
    const url = new URL("https://api.vercel.com/v6/deployments");
    url.searchParams.set("projectId", projectId);
    url.searchParams.set("limit", "10");
    if (teamId) url.searchParams.set("teamId", teamId);
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json();
    if (!response.ok) return reply({ error: data.error?.message || `Vercel request failed (${response.status}).` }, response.status);
    return reply({ deployments: (data.deployments || []).map((d: any) => ({
      id: d.uid, name: d.name, state: d.state, target: d.target, url: d.url ? `https://${d.url}` : null,
      created_at: d.createdAt ? new Date(d.createdAt).toISOString() : null, inspector_url: d.inspectorUrl || null,
    })), checked_at: new Date().toISOString() });
  }

  if (input.action === "ai_assist") {
    try {
      const result = await runAIProvider({
        prompt: input.prompt || "",
        history: input.history || [],
        provider: input.provider || "auto",
      });
      return reply(result);
    } catch (error) {
      return reply({ error: error instanceof Error ? error.message : "AI provider request failed." }, 502);
    }
  }

  return reply({ error: "Unknown action." }, 400);
});
