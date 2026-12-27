import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

function base64url(input: Uint8Array | string) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function encodeLength(length: number): Uint8Array {
  if (length < 128) return Uint8Array.of(length);
  const bytes: number[] = [];
  let remaining = length;
  while (remaining > 0) {
    bytes.unshift(remaining & 255);
    remaining = Math.floor(remaining / 256);
  }
  return Uint8Array.from([0x80 | bytes.length, ...bytes]);
}

function der(tag: number, content: Uint8Array): Uint8Array {
  const length = encodeLength(content.length);
  const result = new Uint8Array(1 + length.length + content.length);
  result[0] = tag;
  result.set(length, 1);
  result.set(content, 1 + length.length);
  return result;
}

function concatenate(parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

// GitHub may provide PKCS#1 ("RSA PRIVATE KEY") or PKCS#8 ("PRIVATE KEY").
function pemToPkcs8Bytes(pem: string): Uint8Array {
  const isPkcs1 = pem.includes("BEGIN RSA PRIVATE KEY");
  const body = pem
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s/g, "");
  const binary = atob(body);
  const keyBytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  if (!isPkcs1) return keyBytes;

  const algorithmIdentifier = Uint8Array.from([
    0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86,
    0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
  ]);
  const version = Uint8Array.from([0x02, 0x01, 0x00]);
  return der(0x30, concatenate([
    version,
    algorithmIdentifier,
    der(0x04, keyBytes),
  ]));
}

async function createAppJwt(appId: string, privateKey: string) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64url(JSON.stringify({ iat: now - 60, exp: now + 8 * 60, iss: appId }));
  const unsigned = `${header}.${payload}`;
  let pkcs8: Uint8Array;
  try { pkcs8 = pemToPkcs8Bytes(privateKey); }
  catch { throw new Error("GitHub App private key is not valid PEM. Re-copy the complete .pem key into Supabase secrets; escaped newlines are now supported."); }
  let key: CryptoKey;
  try { key = await crypto.subtle.importKey(
    "pkcs8",
    pkcs8,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  ); } catch { throw new Error("GitHub App private key could not be imported. Confirm it belongs to this GitHub App and includes the BEGIN/END PRIVATE KEY lines."); }
  const signature = new Uint8Array(await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  ));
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
  if (!response.ok) {
    throw new Error(data.message || `GitHub API returned HTTP ${response.status}`);
  }
  return data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const appId = Deno.env.get("GITHUB_APP_ID");
  const privateKey = (Deno.env.get("GITHUB_APP_PRIVATE_KEY") ?? "").replace(/\\n/g, "\n").replace(/\r\n/g, "\n").trim();
  if (!supabaseUrl || !anonKey || !serviceKey || !appId || !privateKey) {
    return json({ error: "Gateway configuration incomplete. Check Supabase and GitHub App secrets." }, 503);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Sign in required." }, 401);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: "Your ADEVERSE session is invalid." }, 401);

  const admin = createClient(supabaseUrl, serviceKey);
  const { data: access, error: accessError } = await admin
    .from("app_access")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (accessError || access?.role !== "owner") {
    return json({ error: "Founder authorisation required." }, 403);
  }

  let body: {
    action?: string;
    installation_id?: number;
    repository_full_name?: string;
    path?: string;
    ref?: string;
  };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const action = body.action;
  const supportedActions = [
    "link-installation",
    "list-repositories",
    "list-files",
    "read-file",
    "disconnect",
  ];
  if (!supportedActions.includes(action ?? "")) {
    return json({ error: "Unsupported GitHub action." }, 400);
  }

  const repositoryFullName = (body.repository_full_name ?? "").trim();
  const repoMatch = repositoryFullName.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if ((action === "list-files" || action === "read-file") && !repoMatch) {
    return json({ error: "Provide a valid repository in owner/repository format." }, 400);
  }

  const requestedPath = (body.path ?? "").trim().replace(/^\/+|\/+$/g, "");
  if (requestedPath.split("/").some((part) => part === "." || part === "..")) {
    return json({ error: "The requested repository path is invalid." }, 400);
  }

  let installationId = Number(body.installation_id);
  if (action === "link-installation" &&
      (!Number.isSafeInteger(installationId) || installationId <= 0)) {
    return json({ error: "A valid GitHub installation ID is required." }, 400);
  }

  if (["list-repositories", "list-files", "read-file", "disconnect"].includes(action ?? "")) {
    const { data: linked, error } = await admin
      .from("backend_hq_github_installations")
      .select("installation_id")
      .eq("owner_id", user.id)
      .maybeSingle();
    if (error) return json({ error: error.message }, 500);
    if (!linked) return json({ error: "No GitHub App installation is linked yet." }, 404);
    installationId = Number(linked.installation_id);
  }

  try {
    const appJwt = await createAppJwt(appId, privateKey);

    if (action === "disconnect") {
      const { error } = await admin
        .from("backend_hq_github_installations")
        .delete()
        .eq("owner_id", user.id)
        .eq("installation_id", installationId);
      if (error) throw error;

      const { error: auditError } = await admin.from("backend_hq_github_audit").insert({
        owner_id: user.id,
        installation_id: installationId,
        action: "disconnect",
        outcome: "success",
      });
      if (auditError) console.error("GitHub audit insert failed", auditError.message);
      return json({ disconnected: true });
    }

    if (action === "link-installation") {
      const installation = await githubRequest(
        `/app/installations/${installationId}`,
        appJwt,
      );
      if (installation.suspended_at) {
        return json({ error: "This GitHub App installation is suspended." }, 409);
      }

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

      const { error: auditError } = await admin.from("backend_hq_github_audit").insert({
        owner_id: user.id,
        installation_id: installationId,
        action: "link-installation",
        outcome: "success",
        details: { account: installation.account?.login ?? null },
      });
      if (auditError) console.error("GitHub audit insert failed", auditError.message);
    }

    const tokenData = await githubRequest(
      `/app/installations/${installationId}/access_tokens`,
      appJwt,
      "POST",
    );
    if (action === "list-files" || action === "read-file") {
      const repositoryIndex = await githubRequest(
        "/installation/repositories?per_page=100",
        tokenData.token,
      );
      const authorisedRepository = (repositoryIndex.repositories ?? []).find(
        (repo: any) => repo.full_name?.toLowerCase() === repositoryFullName.toLowerCase(),
      );
      if (!authorisedRepository) {
        return json({ error: "This repository is not included in the GitHub App installation. Add it in GitHub App settings first." }, 403);
      }

      const [owner, repoName] = repoMatch!;
      const safePath = requestedPath
        ? "/" + requestedPath.split("/").map(encodeURIComponent).join("/")
        : "";
      const refQuery = body.ref?.trim()
        ? `?ref=${encodeURIComponent(body.ref.trim())}`
        : "";
      const resource = await githubRequest(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/contents${safePath}${refQuery}`,
        tokenData.token,
      );

      if (action === "list-files") {
        if (!Array.isArray(resource)) {
          return json({ error: "The selected path is a file, not a directory." }, 400);
        }
        const { error: auditError } = await admin.from("backend_hq_github_audit").insert({
          owner_id: user.id,
          installation_id: installationId,
          action: "list-files",
          outcome: "success",
          details: { repository: repositoryFullName, path: requestedPath || "/" },
        });
        if (auditError) console.error("GitHub audit insert failed", auditError.message);
        return json({
          repository: repositoryFullName,
          path: requestedPath || "/",
          entries: resource.map((entry: any) => ({
            name: entry.name,
            path: entry.path,
            type: entry.type,
            size: entry.size,
            sha: entry.sha,
            html_url: entry.html_url,
          })),
        });
      }

      if (Array.isArray(resource) || resource.type !== "file") {
        return json({ error: "The requested path is not a file." }, 400);
      }
      if (resource.encoding !== "base64" || typeof resource.content !== "string") {
        return json({ error: "GitHub did not return a readable text file. Large or binary files are not supported in this viewer." }, 415);
      }
      const binary = atob(resource.content.replace(/\s/g, ""));
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      const textContent = new TextDecoder("utf-8", { fatal: false }).decode(bytes);

      const { error: auditError } = await admin.from("backend_hq_github_audit").insert({
        owner_id: user.id,
        installation_id: installationId,
        action: "read-file",
        outcome: "success",
        details: { repository: repositoryFullName, path: requestedPath },
      });
      if (auditError) console.error("GitHub audit insert failed", auditError.message);
      return json({
        repository: repositoryFullName,
        path: resource.path,
        name: resource.name,
        size: resource.size,
        sha: resource.sha,
        content: textContent,
      });
    }

    const repositories = await githubRequest(
      "/installation/repositories?per_page=100",
      tokenData.token,
    );

    const { error: auditError } = await admin.from("backend_hq_github_audit").insert({
      owner_id: user.id,
      installation_id: installationId,
      action: "list-repositories",
      outcome: "success",
      details: {
        repository_count: repositories.total_count ?? repositories.repositories?.length ?? 0,
      },
    });
    if (auditError) console.error("GitHub audit insert failed", auditError.message);

    return json({
      connected: true,
      installation_id: installationId,
      total_count: repositories.total_count ?? repositories.repositories?.length ?? 0,
      repositories: (repositories.repositories ?? []).map((repo: any) => ({
        id: repo.id,
        full_name: repo.full_name,
        private: repo.private,
        default_branch: repo.default_branch,
        html_url: repo.html_url,
        permissions: repo.permissions ?? {},
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "GitHub integration failed.";
    const { error: auditError } = await admin.from("backend_hq_github_audit").insert({
      owner_id: user.id,
      installation_id: Number.isSafeInteger(installationId) ? installationId : null,
      action: action ?? "unknown",
      outcome: "failed",
      details: { message },
    });
    if (auditError) console.error("GitHub failure audit insert failed", auditError.message);
    return json({ error: message }, 502);
  }
});
