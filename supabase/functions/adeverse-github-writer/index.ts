import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://adeverse-git-main-adeverse.vercel.app",
  "https://adeverse-8blmugf37-adeverse.vercel.app",
  "https://adeverse.vercel.app",
]);
function corsFor(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "null",
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}
const json = (body: unknown, req: Request, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsFor(req), "Content-Type": "application/json" } });

function b64url(value: Uint8Array | string): string {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function derLength(length: number): Uint8Array {
  if (length < 128) return Uint8Array.of(length);
  const bytes: number[] = [];
  for (let n = length; n > 0; n = Math.floor(n / 256)) bytes.unshift(n & 255);
  return Uint8Array.from([0x80 | bytes.length, ...bytes]);
}
function der(tag: number, bytes: Uint8Array): Uint8Array {
  const length = derLength(bytes.length), out = new Uint8Array(1 + length.length + bytes.length);
  out[0] = tag; out.set(length, 1); out.set(bytes, 1 + length.length); return out;
}
function join(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.length; } return out;
}
function pemToPkcs8(pem: string): Uint8Array {
  const pkcs1 = pem.includes("BEGIN RSA PRIVATE KEY");
  const body = pem.replace(/-----BEGIN [^-]+-----/g, "").replace(/-----END [^-]+-----/g, "").replace(/\s/g, "");
  const raw = Uint8Array.from(atob(body), c => c.charCodeAt(0));
  if (!pkcs1) return raw;
  const algorithm = Uint8Array.from([0x30,0x0d,0x06,0x09,0x2a,0x86,0x48,0x86,0xf7,0x0d,0x01,0x01,0x01,0x05,0x00]);
  return der(0x30, join([Uint8Array.from([0x02,0x01,0x00]), algorithm, der(0x04, raw)]));
}
async function appJwt(appId: string, pem: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." +
    b64url(JSON.stringify({ iat: now - 60, exp: now + 8 * 60, iss: appId }));
  const key = await crypto.subtle.importKey("pkcs8", pemToPkcs8(pem),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned)));
  return unsigned + "." + b64url(sig);
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function gh(path: string, token: string, method = "GET", body?: unknown) {
  const response = await fetch("https://api.github.com" + path, {
    method,
    headers: {
      Accept: "application/vnd.github+json", Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json",
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "GitHub API returned HTTP " + response.status);
  return data;
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsFor(req) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, req, 405);
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), appId = Deno.env.get("GITHUB_APP_ID");
  const privateKey = Deno.env.get("GITHUB_APP_PRIVATE_KEY");
  if (!url || !anon || !service || !appId || !privateKey) return json({ error: "Writer configuration is incomplete." }, req, 503);
  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Sign in first." }, req, 401);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: "Your ADEVERSE session is invalid." }, req, 401);
  const admin = createClient(url, service);
  const { data: access } = await admin.from("app_access").select("role").eq("user_id", user.id).maybeSingle();
  if (access?.role !== "owner") return json({ error: "Founder authorisation required." }, req, 403);

  let body: { action?: string; repository_full_name?: string; branch?: string; base_branch?: string;
    path?: string; content?: string; message?: string; sha?: string; confirm?: boolean };
  try { body = await req.json(); } catch { return json({ error: "Request body must be valid JSON." }, req, 400); }
  const action = body.action ?? "";
  if (!["create-branch", "create-file", "update-file"].includes(action)) return json({ error: "Unsupported write action." }, req, 400);
  if (body.confirm !== true) return json({ error: "Explicit confirmation is required for every repository write." }, req, 400);
  const fullName = (body.repository_full_name ?? "").trim();
  const match = fullName.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (!match) return json({ error: "Repository must use owner/repository format." }, req, 400);
  const branch = (body.branch ?? "").trim();
  const [owner, repo] = match;
  const safePath = (body.path ?? "").trim().replace(/^\/+|\/+$/g, "");
  if (action !== "create-branch" && (!safePath || safePath.split("/").some(p => !p || p === "." || p === ".." || p.startsWith(".git")))) {
    return json({ error: "A valid repository file path is required." }, req, 400);
  }
  if (!/^[A-Za-z0-9._/-]{1,180}$/.test(branch) || branch.includes("..") || branch.startsWith("/") || branch.endsWith("/") || branch.includes("//")) {
    return json({ error: "Branch name contains unsupported characters or path segments." }, req, 400);
  }
  if (action !== "create-branch" && new TextEncoder().encode(body.content ?? "").length > 300000) {
    return json({ error: "File content exceeds the 300 KB write limit." }, req, 413);
  }
  if (action === "create-branch" && (!/^[A-Za-z0-9._/-]{1,180}$/.test(body.base_branch ?? "") || (body.base_branch ?? "").includes(".."))) {
    return json({ error: "Base branch name is invalid." }, req, 400);
  }
  if (action !== "create-branch" && (!branch || !body.message?.trim() || typeof body.content !== "string")) {
    return json({ error: "A target branch, commit message and file content are required." }, req, 400);
  }
  if (action === "update-file" && !body.sha) return json({ error: "Current file SHA is required to prevent overwriting newer changes." }, req, 400);
  if (action === "create-branch" && (!branch || !body.base_branch?.trim())) return json({ error: "New branch name and base branch are required." }, req, 400);
  if (branch === "main" || branch === "master") return json({ error: "Direct writes to main/master are disabled. Create a feature branch first." }, req, 403);

  let installationId: number | null = null;
  try {
    const { data: installation, error } = await admin.from("backend_hq_github_installations")
      .select("installation_id").eq("owner_id", user.id).maybeSingle();
    if (error) throw error;
    if (!installation) return json({ error: "Connect a GitHub App installation first." }, req, 404);
    installationId = Number(installation.installation_id);
    const jwt = await appJwt(appId, privateKey);
    const tokenRes = await fetch("https://api.github.com/app/installations/" + installationId + "/access_tokens", {
      method: "POST",
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + jwt,
        "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
      body: JSON.stringify({ permissions: { contents: "write" } }),
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData.token) throw new Error(tokenData.message || "Could not create a write-scoped installation token.");
    const token = tokenData.token;
    const installed = await gh("/installation/repositories?per_page=100", token);
    if (!(installed.repositories ?? []).some((r: any) => r.full_name?.toLowerCase() === fullName.toLowerCase())) {
      return json({ error: "This repository is not included in the connected GitHub App installation." }, req, 403);
    }
    const repoInfo = await gh("/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo), token);
    const defaultBranch = repoInfo.default_branch as string;
    if (action !== "create-branch" && branch === defaultBranch) {
      return json({ error: "Writes to the repository default branch are disabled. Use a separate feature branch." }, req, 403);
    }

    let result: unknown;
    if (action === "create-branch") {
      const base = await gh("/repos/" + owner + "/" + repo + "/git/ref/heads/" + encodeURIComponent(body.base_branch!.trim()), token);
      const created = await gh("/repos/" + owner + "/" + repo + "/git/refs", token, "POST",
        { ref: "refs/heads/" + branch, sha: base.object.sha });
      result = { branch, commit_sha: created.object.sha };
    } else if (action === "create-file") {
      result = await gh("/repos/" + owner + "/" + repo + "/contents/" +
        safePath.split("/").map(encodeURIComponent).join("/"), token, "PUT",
        { message: body.message!.trim(), content: toBase64(new TextEncoder().encode(body.content!)), branch });
    } else {
      const current = await gh("/repos/" + owner + "/" + repo + "/contents/" +
        safePath.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(branch), token);
      if (current.sha !== body.sha) return json({ error: "File changed on GitHub since it was loaded. Refresh it before saving to avoid overwriting newer work." }, req, 409);
      result = await gh("/repos/" + owner + "/" + repo + "/contents/" +
        safePath.split("/").map(encodeURIComponent).join("/"), token, "PUT",
        { message: body.message!.trim(), content: toBase64(new TextEncoder().encode(body.content!)), sha: body.sha, branch });
    }
    const commitSha = (result as any)?.commit?.sha ?? (result as any)?.commit_sha ?? null;
    await admin.from("backend_hq_github_audit").insert({
      owner_id: user.id, installation_id: installationId, action: "writer-" + action, outcome: "success",
      details: { repository: fullName, branch, path: safePath || null, commit_sha: commitSha, default_branch_protected: true },
    });
    return json({ success: true, action, repository: fullName, branch, path: safePath || null, commit_sha: commitSha }, req);
  } catch (error) {
    const message = error instanceof Error ? error.message : "GitHub write operation failed.";
    if (installationId) await admin.from("backend_hq_github_audit").insert({
      owner_id: user.id, installation_id: installationId, action: "writer-" + action, outcome: "failed",
      details: { repository: fullName, branch: branch || null, path: safePath || null, error: message },
    });
    console.error("ADEVERSE GitHub writer error:", message);
    return json({ error: message }, req, 502);
  }
});
