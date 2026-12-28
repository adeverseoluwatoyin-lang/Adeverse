import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const INTERNAL_SECRET = Deno.env.get("ADEVERSE_INTERNAL_SECRET")!;
function corsHeaders(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = origin === "https://adeverse.vercel.app" ||
    origin === "http://localhost:5173" ||
    /^https:\/\/adeverse(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(origin);
  return {
    ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-api-version, x-requested-with",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(data), {
  status, headers: { ...headers, "Content-Type": "application/json" },
});
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, "Content-Type": "application/json" },
});

function extractJson(text: string) {
  const cleaned = text.trim().replace(/^\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`$/, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("The AI did not return a valid JSON schema plan.");
  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  if (!parsed || !Array.isArray(parsed.operations)) throw new Error("The AI response is missing the operations array.");
  if (parsed.operations.length > 20) throw new Error("The plan exceeds the 20-operation limit.");
  return parsed;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, corsHeaders(req));
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !INTERNAL_SECRET) return json({ error: "AI SQL writer is not configured. Check SUPABASE_URL, SUPABASE_ANON_KEY and ADEVERSE_INTERNAL_SECRET in this function's secrets." }, 503, corsHeaders(req));
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Sign-in required. Refresh your ADEVERSE session and try again." }, 401, corsHeaders(req));
  try {
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const authResult = await userClient.auth.getUser();
    if (authResult.error || !authResult.data.user) return json({ error: "Invalid session. Sign out and sign in again, then retry." }, 401, corsHeaders(req));
    const { data: access, error: accessError } = await userClient.from("app_access")
      .select("role").eq("user_id", authResult.data.user.id).maybeSingle();
    if (accessError || access?.role !== "owner") return json({ error: "Founder access required. The signed-in account must have app_access.role = owner." }, 403, corsHeaders(req));

    const body = await req.json().catch(() => null);
    const request = typeof body?.request === "string" ? body.request.trim() : "";
    const schemaContext = typeof body?.schema_context === "string" ? body.schema_context.slice(0, 12000) : "";
    if (!request || request.length > 6000) return json({ error: "Describe the schema change in 1–6,000 characters." }, 400, corsHeaders(req));

    const system = [
      "You are ADEVERSE AI SQL Architect. Return ONLY valid JSON, no markdown, with shape {summary:string,warnings:string[],operations:[]}.",
      "Allowed operations ONLY:",
      '{"type":"create_table","schema":"public","table":"lowercase_identifier","columns":[{"name":"lowercase_identifier","type":"uuid|text|integer|bigint|boolean|timestamptz|date|jsonb|numeric|double precision","nullable":true,"default":"gen_random_uuid()|now()|true|false|0","primary_key":true,"unique":false}]}',
      '{"type":"add_column","schema":"public","table":"existing_table","column":"lowercase_identifier","column_type":"one allowed type","nullable":true,"default":"one allowed default"}',
      '{"type":"create_index","schema":"public","table":"existing_table","index_name":"lowercase_identifier","columns":["column_a"]}',
      "Rules: public schema only; 1-20 operations; max 30 columns per table; never create functions, triggers, policies, roles, grants, extensions, views, or storage objects. Never drop, truncate, delete, update, insert or modify data. Never use foreign-key references or custom types. Use only allowlisted defaults.",
      "If unsafe, ambiguous or outside scope, return an empty operations array and explain in warnings. Do not invent existing tables or columns; if unknown, warn and request schema confirmation. Use conservative names and types."
    ].join("\n");
    const response = await fetch(SUPABASE_URL + "/functions/v1/adeverse-ai-engine", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-adeverse-internal-secret": INTERNAL_SECRET },
      body: JSON.stringify({
        assistant_key: "software",
        messages: [
          { role: "system", content: system },
          { role: "user", content: "User request:\n" + request + "\n\nKnown schema context:\n" + (schemaContext || "No schema context supplied. Do not assume existing tables.") },
        ],
      }),
      signal: AbortSignal.timeout(60000),
    });
    const ai = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(ai.error ?? "AI engine failed (" + response.status + ").");
    const plan = extractJson(String(ai.answer ?? ""));
    return json({ plan, provider: ai.provider, model: ai.model, executable: plan.operations.length > 0 }, 200, corsHeaders(req));
  } catch (error) {
    console.error("ADEVERSE AI SQL writer:", error);
    return json({ error: error instanceof Error ? error.message : "AI SQL generation failed." }, 500, corsHeaders(req));
  }
});
