import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function base64url(input: Uint8Array | string) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  bytes.forEach((byte) => binary += String.fromCharCode(byte));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToBytes(pem: string) {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----/g, "").replace(/-----END PRIVATE KEY-----/g, "").replace(/\s/g, "");
  const binary = atob(body);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function createAppJwt(appId: string, privateKey: string) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64url(JSON.stringify({ iat: now - 60, exp: now + 8 * 60, iss: appId }));
  const unsigned = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    "pkcs8", pemToBytes(privateKey), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned)));
  return `${unsigned}.${base64url(signature)}`;
}

async function githubRequest(path: string, token: string, method = "GET") {
  const response = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
    },
    ...(method === "POST" ? { body: "{}" } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `GitHub API returned HTTP ${response.status}`);
  return data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const appId = Deno.env.get("GITHUB_APP_ID");
  const privateKey = Deno.env.get("GITHUB_APP_PRIVATE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey || !appId || !privateKey) {
    return json({ error: "GitHub App gateway is not configured. Add GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY as Edge Function secrets." }, 503);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Sign in required." }, 401);
  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: "Your ADEVERSE session is invalid." }, 401);

  const admin = createClient(supabaseUrl, serviceKey);
  const { data: access, error: accessError } = await admin.from("app_access")
    .select("role").eq("user_id", user.id).maybeSingle();
  if (accessError || access?.role !== "owner") return json({ error: "Founder authorisation required." }, 403);

  let body: { action?: string; installation_id?: number };
  try { body = await req.json(); } catch { return json({ error: "Invalid request body." }, 400); }
  const action = body.action;
  if (!["link-installation", "list-repositories", "disconnect"].includes(action ?? "")) {
    return json({ error: "Unsupported GitHub action." }, 400);
  }

  let installationId = Number(body.installation_id);
  if (!Number.isSafeInteger(installationId) || installationId <= 0) {
    if (action !== "list-repositories" && action !== "disconnect") return json({ error: "A valid GitHub installation ID is required." }, 400);
  }
  if (action === "list-repositories" || action === "disconnect") {
    const { data: linked } = await admin.from("backend_hq_github_installations")
      .select("installation_id").eq("owner_id", user.id).maybeSingle();
    if (!linked) return json({ error: "No GitHub App installation is linked yet." }, 404);
    installationId = Number(linked.installation_id);
  }

  try {
    const appJwt = await createAppJwt(appId, privateKey);
    if (action === "disconnect") {
      const { error } = await admin.from("backend_hq_github_installations")
        .delete().eq("owner_id", user.id).eq("installation_id", installationId);
      if (error) throw error;
      await admin.from("backend_hq_github_audit").insert({ owner_id: user.id, installation_id: installationId, action: "disconnect", outcome: "success" });
      return json({ disconnected: true });
    }

    if (action === "link-installation") {
      const installation = await githubRequest(`/app/installations/${installationId}`, appJwt);
      if (installation.suspended_at) return json({ error: "This GitHub App installation is suspended." }, 409);
      const { error } = await admin.from("backend_hq_github_installations").upsert({
        owner_id: user.id,
        installation_id: installationId,
        account_login: installation.account?.login ?? "Unknown",
        account_type: installation.account?.type ?? "User",
        repository_selection: installation.repository_selection ?? "selected",
        permissions: installation.permissions ?? {},
        suspended_at: null,
        updated_at: new Date().toISOString(),
      }, { onConflict: "installation_id" });
      if (error) throw error;
      await admin.from("backend_hq_github_audit").insert({ owner_id: user.id, installation_id: installationId, action: "link-installation", outcome: "success", details: { account: installation.account?.login ?? null } });
    }

    const tokenData = await githubRequest(`/app/installations/${installationId}/access_tokens`, appJwt, "POST");
    const repositories = await githubRequest("/installation/repositories?per_page=100", tokenData.token);
    if (action === "link-installation") {
      const { error } = await admin.from("backend_hq_github_audit").insert({
        owner_id: user.id, installation_id: installationId, action: "list-repositories", outcome: "success",
        details: { repository_count: repositories.total_count ?? repositories.repositories?.length ?? 0 },
      });
      if (error) console.error("GitHub audit insert failed", error.message);
    }
    return json({
      connected: true,
      installation_id: installationId,
      account: repositories.repositories?.[0]?.owner?.login ?? null,
      total_count: repositories.total_count ?? repositories.repositories?.length ?? 0,
      repositories: (repositories.repositories ?? []).map((repo: any) => ({
        id: repo.id, full_name: repo.full_name, private: repo.private,
        default_branch: repo.default_branch, html_url: repo.html_url,
        permissions: repo.permissions ?? {},
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "GitHub integration failed.";
    await admin.from("backend_hq_github_audit").insert({
      owner_id: user.id, installation_id: Number.isSafeInteger(installationId) ? installationId : null,
      action: action ?? "unknown", outcome: "failed", details: { message },
    });
    return json({ error: message }, 502);
  }
});
