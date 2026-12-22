import { createClient } from "npm:@supabase/supabase-js@2";
import { assistants, requestGroq, type ChatMessage } from "./ai-engine.ts";
import { getConversationHistory, getSavedMemories, loadCompanionContext, saveChatMessage, touchConversation } from "./memory.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const groqKey = Deno.env.get("GROQ_API_KEY");
const groqModel = Deno.env.get("GROQ_MODEL") ?? "openai/gpt-oss-20b";
const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
function json(data: unknown, status = 200) { return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }); }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!supabaseUrl || !anonKey || !serviceKey || !groqKey) return json({ error: "ADEVERSE AI is not configured. Add GROQ_API_KEY to Supabase Edge Function secrets." }, 503);
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Sign-in required." }, 401);

  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false, autoRefreshToken: false } });
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "Invalid session." }, 401);
    const ownerId = authData.user.id;
    const body = await req.json().catch(() => null);
    const assistantKey = typeof body?.assistant_key === "string" ? body.assistant_key : "personal";
    const assistant = assistants[assistantKey];
    const companionId = typeof body?.companion_id === "string" ? body.companion_id : null;
    const prompt = typeof body?.message === "string" ? body.message.trim() : "";
    if (!assistant || !prompt || prompt.length > 12000) return json({ error: "Choose a valid assistant and enter a message under 12,000 characters." }, 400);

    let companionContext = "";
    if (assistantKey === "virtual_friend" || assistantKey === "virtual_girlfriend") {
      if (!companionId) return json({ error: "Choose a Virtual Universe companion first." }, 400);
      const result = await loadCompanionContext(admin, ownerId, companionId, assistantKey);
      if (result instanceof Response) return new Response(result.body, { status: result.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      companionContext = result;
    } else if (companionId) return json({ error: "Companion IDs are only valid for Virtual Friend or Virtual Girlfriend chats." }, 400);

    let conversationId = typeof body?.conversation_id === "string" ? body.conversation_id : null;
    if (conversationId) {
      const { data: existing, error } = await admin.from("adeverse_ai_conversations").select("id, assistant_key")
        .eq("id", conversationId).eq("owner_id", ownerId).maybeSingle();
      if (error || !existing) return json({ error: "Conversation not found." }, 404);
      if (existing.assistant_key !== assistantKey) return json({ error: "This conversation belongs to a different assistant." }, 409);
    } else {
      const title = prompt.replace(/\s+/g, " ").slice(0, 72) || "New conversation";
      const { data: created, error } = await admin.from("adeverse_ai_conversations")
        .insert({ owner_id: ownerId, assistant_key: assistantKey, title }).select("id").single();
      if (error || !created) return json({ error: "Could not create conversation." }, 500);
      conversationId = created.id;
    }

    const recent = await getConversationHistory(admin, ownerId, conversationId);
    const memoryContext = await getSavedMemories(admin, ownerId);
    const messages: ChatMessage[] = [
      { role: "system", content: assistant.instruction + "\nYou are part of ADEVERSE, a private founder-controlled personal digital environment. Keep personal information private. You may use only conversation context and explicit saved memories supplied here. Do not claim to control other departments or perform actions unless an authorised tool actually does so." + (memoryContext ? "\nFounder-approved saved memories:\n" + memoryContext : "") + companionContext },
      ...recent.map((item: any) => ({ role: item.role as "user" | "assistant", content: item.content })),
      { role: "user", content: prompt },
    ];
    try { await saveChatMessage(admin, conversationId, ownerId, "user", prompt); }
    catch { return json({ error: "Could not save your message." }, 500); }

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(JSON.stringify({ type: "start", conversation_id: conversationId, assistant: assistant.label }) + "\n"));
        const abortController = new AbortController();
        const timeout = setTimeout(() => abortController.abort(), 55000);
        requestGroq(messages, groqKey!, groqModel, abortController.signal, (delta) => {
          controller.enqueue(encoder.encode(JSON.stringify({ type: "delta", text: delta }) + "\n"));
        }).then(async (answer) => {
          await saveChatMessage(admin, conversationId!, ownerId, "assistant", answer);
          await touchConversation(admin, conversationId!, ownerId);
          controller.enqueue(encoder.encode(JSON.stringify({ type: "done", answer }) + "\n"));
          controller.close();
        }).catch((error) => {
          console.error("ADEVERSE AI stream failure:", error);
          controller.enqueue(encoder.encode(JSON.stringify({ type: "error", error: error instanceof Error ? error.message : "AI request failed." }) + "\n"));
          controller.close();
        }).finally(() => clearTimeout(timeout));
      },
      cancel() { /* Client disconnected; upstream request is bounded by timeout. */ },
    });
    return new Response(stream, { status: 200, headers: { ...corsHeaders, "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" } });
  } catch (error) {
    console.error("ADEVERSE AI gateway failure:", error);
    return json({ error: error instanceof Error && error.name === "AbortError" ? "The AI request timed out. Please retry." : error instanceof Error ? error.message : "Unexpected ADEVERSE AI service error." }, 500);
  }
});
