import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const INTERNAL_SECRET = Deno.env.get("ADEVERSE_INTERNAL_SECRET")!;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function callService(name: string, payload: unknown) {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-adeverse-internal-secret": INTERNAL_SECRET },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? `${name} request failed (${response.status}).`);
  return data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !INTERNAL_SECRET) return json({ error: "ADEVERSE AI gateway is not configured." }, 503);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Sign-in required." }, 401);

  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const { data, error } = await userClient.auth.getUser();
    if (error || !data.user) return json({ error: "Invalid session." }, 401);
    const { data: access, error: accessError } = await userClient.from("app_access")
      .select("role").eq("user_id", data.user.id).maybeSingle();
    if (accessError || access?.role !== "owner") return json({ error: "Founder access required." }, 403);
    const body = await req.json().catch(() => null);
    const assistantKey = typeof body?.assistant_key === "string" ? body.assistant_key : "personal";
    const prompt = typeof body?.message === "string" ? body.message.trim() : "";
    const companionId = typeof body?.companion_id === "string" ? body.companion_id : null;
    if (!prompt || prompt.length > 12000) return json({ error: "Enter a message under 12,000 characters." }, 400);

    const context = await callService("adeverse-ai-memory", {
      action: "prepare", owner_id: data.user.id, assistant_key: assistantKey,
      conversation_id: typeof body?.conversation_id === "string" ? body.conversation_id : null,
      companion_id: companionId, message: prompt,
    });
    const result = await callService("adeverse-ai-engine", {
      messages: context.messages, assistant_key: assistantKey,
    });
    await callService("adeverse-ai-memory", {
      action: "save", owner_id: data.user.id, conversation_id: context.conversation_id,
      user_message: prompt, assistant_message: result.answer,
    });

    const encoder = new TextEncoder();
    const lines = [
      { type: "start", conversation_id: context.conversation_id, assistant: context.assistant_label, provider: result.provider, model: result.model, fallback_used: result.fallback_used },
      { type: "delta", text: result.answer },
      { type: "done", answer: result.answer },
    ];
    const stream = new ReadableStream({
      start(controller) {
        for (const line of lines) controller.enqueue(encoder.encode(JSON.stringify(line) + "\n"));
        controller.close();
      },
    });
    return new Response(stream, { status: 200, headers: { ...cors, "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform" } });
  } catch (error) {
    console.error("ADEVERSE AI gateway error:", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected ADEVERSE AI error." }, 500);
  }
});
