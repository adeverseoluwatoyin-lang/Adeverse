import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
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

type ProviderName = "groq" | "openrouter";
type ProviderConfig = { name: ProviderName; key: string; model: string; endpoint: string };

function configuredProviders(): ProviderConfig[] {
  const groqKey = Deno.env.get("GROQ_API_KEY");
  const openrouterKey = Deno.env.get("OPENROUTER_API_KEY");
  const available: Record<ProviderName, ProviderConfig | null> = {
    groq: groqKey ? { name: "groq", key: groqKey, model: Deno.env.get("GROQ_MODEL") ?? "openai/gpt-oss-20b", endpoint: "https://api.groq.com/openai/v1/chat/completions" } : null,
    openrouter: openrouterKey ? { name: "openrouter", key: openrouterKey, model: Deno.env.get("OPENROUTER_MODEL") ?? "openai/gpt-oss-20b", endpoint: "https://openrouter.ai/api/v1/chat/completions" } : null,
  };
  const order = (Deno.env.get("ADEVERSE_AI_PROVIDER_ORDER") ?? "groq,openrouter").split(",").map((v) => v.trim().toLowerCase());
  const providers: ProviderConfig[] = [];
  for (const name of order) if ((name === "groq" || name === "openrouter") && available[name] && !providers.some((p) => p.name === name)) providers.push(available[name]!);
  for (const name of ["groq", "openrouter"] as ProviderName[]) if (available[name] && !providers.some((p) => p.name === name)) providers.push(available[name]!);
  return providers;
}

let providerTurn = 0;

async function generateWithAdeverseProviders(messages: { role: "system" | "user" | "assistant"; content: string }[]) {
  const providers = configuredProviders();
  if (!providers.length) throw new Error("No ADEVERSE AI provider is configured. Check GROQ_API_KEY and OPENROUTER_API_KEY in Supabase Edge Function secrets.");
  const failures: string[] = [];
  const mode = (Deno.env.get("ADEVERSE_AI_ROUTING_MODE") ?? "round_robin").toLowerCase();
  const orderedProviders = mode === "priority" || providers.length < 2 ? providers : providers.map((_, index) => providers[(providerTurn + index) % providers.length]);
  if (mode !== "priority" && providers.length > 1) providerTurn = (providerTurn + 1) % providers.length;
  for (const provider of orderedProviders) {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json", Authorization: "Bearer " + provider.key };
      if (provider.name === "openrouter") {
        headers["HTTP-Referer"] = Deno.env.get("OPENROUTER_SITE_URL") ?? "https://adeverse.vercel.app";
        headers["X-Title"] = "ADEVERSE";
      }
      const response = await fetch(provider.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({ model: provider.model, messages, temperature: 0.65, max_tokens: 1800, stream: false }),
        signal: AbortSignal.timeout(55000),
      });
      if (!response.ok) {
        const details = await response.text().catch(() => "");
        throw new Error(provider.name + " returned HTTP " + response.status + ": " + details.slice(0, 700));
      }
      const payload = await response.json();
      const answer = payload?.choices?.[0]?.message?.content;
      if (typeof answer !== "string" || !answer.trim()) throw new Error(provider.name + " returned an empty response.");
      return { answer: answer.trim(), provider: provider.name, model: provider.model, usage: payload?.usage ?? null, fallback_used: failures.length > 0 };
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unknown provider error";
      failures.push(reason);
      console.error("ADEVERSE SQL Writer provider failed", { provider: provider.name, reason });
    }
  }
  throw new Error("All configured ADEVERSE AI providers failed. " + failures.join(" | "));
}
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
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return json({ error: "AI SQL writer is not configured. Check SUPABASE_URL and SUPABASE_ANON_KEY." }, 503, corsHeaders(req));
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
    const ai = await generateWithAdeverseProviders([
      { role: "system", content: system },
      { role: "user", content: "User request:\n" + request + "\n\nKnown schema context:\n" + (schemaContext || "No schema context supplied. Do not assume existing tables.") },
    ]);
    const plan = extractJson(String(ai.answer ?? ""));
    return json({ plan, provider: ai.provider, model: ai.model, executable: plan.operations.length > 0 }, 200, corsHeaders(req));
  } catch (error) {
    console.error("ADEVERSE AI SQL writer:", error);
    return json({ error: error instanceof Error ? error.message : "AI SQL generation failed." }, 500, corsHeaders(req));
  }
});
