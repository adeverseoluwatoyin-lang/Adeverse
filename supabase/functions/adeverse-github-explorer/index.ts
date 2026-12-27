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
  const length = derLength(bytes.length);
  const output = new Uint8Array(1 + length.length + bytes.length);
  output[0] = tag;
  output.set(length, 1);
  output.set(bytes, 1 + length.length);
  return output;
}

function joinBytes(parts: Uint8Array[]): Uint8Array {
  const output = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function pemToPkcs8(pem: string): Uint8Array {
  const pkcs1 = pem.includes("BEGIN RSA PRIVATE KEY");
  const body = pem
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s/g, "");
  const raw = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
  if (!pkcs1) return raw;

  const rsaAlgorithm = Uint8Array.from([
    0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86,
    0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
  ]);
  return der(0x30, joinBytes([
    Uint8Array.from([0x02, 0x01, 0x00]),
    rsaAlgorithm,
    der(0x04, raw),
  ]));
}

async function createAppJwt(appId: string, pem: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({ iat: now - 60, exp: now + 8 * 60, iss: appId }));
  const unsigned = header + "." + payload;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToPkcs8(pem),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  ));
  return unsigned + "." + b64url(signature);
}

async function githubGet(path: string, token: string) {
  const response = await fetch("https://api.github.com" + path, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "GitHub API returned HTTP " + response.status);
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
  const privateKey = Deno.env.get("GITHUB_APP_PRIVATE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey || !appId || !privateKey) {
    return json({ error: "GitHub explorer configuration is incomplete. Check the Supabase and GitHub App secrets." }, 503);
  }

  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Sign in to ADEVERSE first." }, 401);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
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
    repository_full_name?: string;
    path?: string;
    ref?: string;
  };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Request body must be valid JSON." }, 400);
  }

  if (!["list-files", "read-file"].includes(body.action ?? "")) {
    return json({ error: "Supported actions are list-files and read-file." }, 400);
  }

  const fullName = (body.repository_full_name ?? "").trim();
  const match = fullName.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (!match) return json({ error: "Repository must use owner/repository format." }, 400);

  const path = (body.path ?? "").trim().replace(/^\/+|\/+$/g, "");
  if (path.split("/").some((part) => part === "." || part === "..")) {
    return json({ error: "Invalid repository path." }, 400);
  }
  const ref = (body.ref ?? "").trim();

  try {
    const { data: installation, error: installationError } = await admin
      .from("backend_hq_github_installations")
      .select("installation_id")
      .eq("owner_id", user.id)
      .maybeSingle();
    if (installationError) throw installationError;
    if (!installation) return json({ error: "Connect your GitHub App installation first." }, 404);

    const appJwt = await createAppJwt(appId, privateKey);
    const installationId = Number(installation.installation_id);
    const tokenData = await githubGet(
      "/app/installations/" + installationId + "/access_tokens",
      appJwt,
    ).catch(async (error) => {
      // Token creation is POST; keep this branch explicit rather than exposing App credentials.
      const response = await fetch("https://api.github.com/app/installations/" + installationId + "/access_tokens", {
        method: "POST",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: "Bearer " + appJwt,
          "X-GitHub-Api-Version": "2022-11-28",
          "Content-Type": "application/json",
        },
        body: "{}",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || (error instanceof Error ? error.message : "Could not create installation token."));
      return data;
    });

    const repositoryList = await githubGet("/installation/repositories?per_page=100", tokenData.token);
    const permitted = (repositoryList.repositories ?? []).some(
      (repo: any) => repo.full_name?.toLowerCase() === fullName.toLowerCase(),
    );
    if (!permitted) {
      return json({ error: "This repository is not authorised for this GitHub App installation. Add it in GitHub App settings." }, 403);
    }

    const encodedPath = path
      ? "/" + path.split("/").map(encodeURIComponent).join("/")
      : "";
    const query = ref ? "?ref=" + encodeURIComponent(ref) : "";
    const [owner, repository] = match;
    const resource = await githubGet(
      "/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repository) +
      "/contents" + encodedPath + query,
      tokenData.token,
    );

    if (body.action === "list-files") {
      if (!Array.isArray(resource)) return json({ error: "The selected path is a file, not a folder." }, 400);
      await admin.from("backend_hq_github_audit").insert({
        owner_id: user.id,
        installation_id: installationId,
        action: "explorer-list-files",
        outcome: "success",
        details: { repository: fullName, path: path || "/" },
      });
      return json({
        repository: fullName,
        path: path || "/",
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
      return json({ error: "This file is binary or too large for text preview." }, 415);
    }
    if (resource.size > 350000) return json({ error: "File preview is limited to 350 KB." }, 413);

    const raw = atob(resource.content.replace(/\s/g, ""));
    const bytes = Uint8Array.from(raw, (char) => char.charCodeAt(0));
    const content = new TextDecoder("utf-8", { fatal: false }).decode(bytes);

    await admin.from("backend_hq_github_audit").insert({
      owner_id: user.id,
      installation_id: installationId,
      action: "explorer-read-file",
      outcome: "success",
      details: { repository: fullName, path: resource.path },
    });

    return json({
      repository: fullName,
      path: resource.path,
      name: resource.name,
      size: resource.size,
      sha: resource.sha,
      content,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "GitHub file explorer failed.";
    console.error("ADEVERSE GitHub explorer error:", message);
    return json({ error: message }, 502);
  }
});
