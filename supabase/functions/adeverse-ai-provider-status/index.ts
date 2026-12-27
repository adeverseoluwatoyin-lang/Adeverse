import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return json({ error: "Supabase server configuration is incomplete." }, 503);
  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Sign in required." }, 401);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: "Your ADEVERSE session is invalid." }, 401);
  const admin = createClient(url, service);
  const { data: access, error } = await admin.from("app_access").select("role").eq("user_id", user.id).maybeSingle();
  if (error || access?.role !== "owner") return json({ error: "Founder authorisation required." }, 403);

  const groq = Boolean(Deno.env.get("GROQ_API_KEY"));
  const openrouter = Boolean(Deno.env.get("OPENROUTER_API_KEY"));
  const internalSecret = Boolean(Deno.env.get("ADEVERSE_INTERNAL_SECRET"));
  const providers = [];
  if (groq) providers.push({ name: "Groq", configured: true, model: Deno.env.get("GROQ_MODEL") || "openai/gpt-oss-20b" });
  if (openrouter) providers.push({ name: "OpenRouter", configured: true, model: Deno.env.get("OPENROUTER_MODEL") || "openai/gpt-oss-20b" });
  return json({
    configured: providers.length > 0 && internalSecret,
    providers,
    missing: [
      ...(!groq ? ["GROQ_API_KEY"] : []),
      ...(!openrouter ? ["OPENROUTER_API_KEY"] : []),
      ...(!internalSecret ? ["ADEVERSE_INTERNAL_SECRET"] : []),
    ],
    routing_mode: Deno.env.get("ADEVERSE_AI_ROUTING_MODE") || "round_robin",
    provider_order: Deno.env.get("ADEVERSE_AI_PROVIDER_ORDER") || "groq,openrouter",
    note: "This verifies that credentials are present, not that a provider API key is valid or reachable. Secret values are never returned.",
  });
});
