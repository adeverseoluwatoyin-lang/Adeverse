// Supabase Edge Function: software-office-gateway
// Configure GITHUB_TOKEN, VERCEL_TOKEN, OPENROUTER_API_KEY and
// SOFTWARE_OFFICE_OWNER_USER_ID as Edge Function secrets.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

  let input: { action?: string; repository?: string; vercelProjectId?: string; prompt?: string; history?: Array<{role:string;content:string}> };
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
    const apiKey = Deno.env.get("OPENROUTER_API_KEY");
    if (!apiKey) return reply({ error: "AI assistant is not configured. Add OPENROUTER_API_KEY to Supabase Edge Function secrets." }, 503);
    const prompt = (input.prompt || "").trim();
    if (!prompt) return reply({ error: "Enter a question or development task." }, 400);
    const history = (input.history || []).filter((m) => ["user", "assistant"].includes(m.role) && typeof m.content === "string").slice(-10);
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "HTTP-Referer": "https://adeverse.vercel.app", "X-Title": "ADEVERSE Software Engineering Office" },
      body: JSON.stringify({
        model: Deno.env.get("OPENROUTER_MODEL") || "openai/gpt-4o-mini",
        messages: [
          { role: "system", content: "You are ADESHINA X, a senior software engineering assistant inside ADEVERSE. Give accurate, practical React, TypeScript, Supabase, SQL, GitHub, Vercel, testing and security guidance. Never claim to have inspected a repository, run code, deployed an app, or changed a database unless the tool result proves it. Flag destructive SQL and security risks. Give copy-ready code when useful." },
          ...history,
          { role: "user", content: prompt },
        ],
        temperature: 0.25,
      }),
    });
    const data = await response.json();
    if (!response.ok) return reply({ error: data.error?.message || `AI provider request failed (${response.status}).` }, response.status);
    return reply({ answer: data.choices?.[0]?.message?.content || "The AI provider returned an empty response.", model: data.model });
  }

  return reply({ error: "Unknown action." }, 400);
});
