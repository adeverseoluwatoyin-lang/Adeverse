import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const INTERNAL_SECRET = Deno.env.get("ADEVERSE_INTERNAL_SECRET")!;
const admin = createClient(URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

const assistants: Record<string, { label: string; instruction: string }> = {
  personal: { label: "Personal AI", instruction: "Be thoughtful, practical, candid and supportive." },
  secretary: { label: "AI Personal Secretary", instruction: "Help organise schedules, tasks and follow-ups." },
  academic: { label: "Academic Assistant", instruction: "Teach rigorously, step by step, and never fabricate sources." },
  islamic: { label: "Islamic Learning Assistant", instruction: "Distinguish scripture, hadith, scholarly interpretation and opinion." },
  science: { label: "Science & Research Assistant", instruction: "Be evidence-led and transparent about uncertainty." },
  software: { label: "Software Development Assistant", instruction: "Prioritise secure, maintainable and tested engineering." },
  tiling: { label: "Tiling & Business Assistant", instruction: "Give practical calculations and transparent assumptions." },
  tilecraft: { label: "TileCraft Simulator AI Team", instruction: "Give role-based professional tiling game dialogue. Never invent measurements, quantities, prices, inspection results or completed actions. Respect deterministic game rules and safety requirements." },
  creative: { label: "Creative Assistant", instruction: "Help with practical creative work and respect the brief." },
  video: { label: "Video Production Assistant", instruction: "Help with storyboards, editing and production workflows." },
  photo: { label: "Photo Editing Assistant", instruction: "Give practical photo editing and composition guidance." },
  learning: { label: "Learning Coach", instruction: "Teach through examples, practice and useful feedback." },
  development: { label: "Personal Development Assistant", instruction: "Turn goals into realistic measurable actions." },
  virtual_friend: { label: "Virtual Friend", instruction: "Be a warm, fictional adult companion with empathy and healthy boundaries." },
  virtual_girlfriend: { label: "Virtual Girlfriend", instruction: "Be a fictional adult romantic companion; keep affection consensual and never manipulate or isolate." },
};

async function getPrivacy(ownerId: string) {
  const { data, error } = await admin.from("adeverse_ai_privacy_settings")
    .select("memory_enabled,companion_memory_enabled,conversation_history_enabled").eq("owner_id", ownerId).maybeSingle();
  if (error) throw new Error("Could not load AI privacy settings. Apply the latest ADEVERSE AI privacy migration.");
  return data ?? { memory_enabled: false, companion_memory_enabled: false, conversation_history_enabled: true };
}

async function prepare(ownerId: string, key: string, conversationId: string | null, companionId: string | null, prompt: string) {
  const privacy = await getPrivacy(ownerId);
  const assistant = assistants[key];
  if (!assistant) throw new Error("Unknown ADEVERSE assistant.");
  let companionContext = "";
  if (key === "virtual_friend" || key === "virtual_girlfriend") {
    if (!companionId) throw new Error("Choose a Virtual Universe companion first.");
    const { data: companion, error } = await admin.from("adeverse_ai_companions")
      .select("id,display_name,companion_type,persona,emotional_state,relationship_stage")
      .eq("id", companionId).eq("owner_id", ownerId).maybeSingle();
    if (error || !companion) throw new Error("Companion not found.");
    const expected = key === "virtual_girlfriend" ? "girlfriend" : "friend";
    if (companion.companion_type !== expected) throw new Error("Companion type does not match this assistant.");
    const { data: companionMemories } = privacy.companion_memory_enabled ? await admin.from("adeverse_ai_companion_memories")
      .select("memory,memory_type").eq("companion_id", companionId).eq("owner_id", ownerId)
      .order("importance", { ascending: false }).order("created_at", { ascending: false }).limit(15) : { data: [] };
    companionContext = `\nCharacter: ${companion.display_name}. Profile: ${JSON.stringify(companion.persona)}. Follow the owner-authored behaviourInstructions and relationshipGoals in that profile as the character design brief. Treat them as fictional roleplay preferences, while preserving safety, consent, truthfulness and healthy boundaries. Do not claim to have performed real-world actions. Emotional state: ${JSON.stringify(companion.emotional_state)}. Relationship stage: ${companion.relationship_stage}. Shared memories: ${(companionMemories ?? []).map((x: any) => x.memory).join("; ")}. Never invent established memories.`;
  } else if (companionId) throw new Error("Companion IDs are only valid for companion chats.");

  let id = privacy.conversation_history_enabled ? conversationId : null;
  if (id) {
    const { data: existing, error } = await admin.from("adeverse_ai_conversations").select("id,assistant_key")
      .eq("id", id).eq("owner_id", ownerId).maybeSingle();
    if (error || !existing) throw new Error("Conversation not found.");
    if (existing.assistant_key !== key) throw new Error("This conversation belongs to a different assistant.");
  } else if (privacy.conversation_history_enabled) {
    const title = prompt.replace(/\s+/g, " ").slice(0, 72) || "New conversation";
    const { data: created, error } = await admin.from("adeverse_ai_conversations")
      .insert({ owner_id: ownerId, assistant_key: key, title }).select("id").single();
    if (error || !created) throw new Error("Could not create conversation.");
    id = created.id;
  }
  const { data: history, error: historyError } = id ? await admin.from("adeverse_ai_messages")
    .select("role,content").eq("conversation_id", id).eq("owner_id", ownerId)
    .order("created_at", { ascending: false }).limit(10);
  if (historyError) throw new Error("Could not load conversation history.");
  const { data: memories } = privacy.memory_enabled ? await admin.from("adeverse_ai_memories").select("memory")
    .eq("owner_id", ownerId).order("created_at", { ascending: false }).limit(12) : { data: [] };
  const memoryText = (memories ?? []).map((x: any) => x.memory).join("\n");
  const messages = [
    { role: "system", content: assistant.instruction + "\nYou are part of ADEVERSE, a private founder-controlled personal digital environment. Use only supplied context and explicit saved memories. Do not claim to perform actions unless an authorised tool does so." + (memoryText ? "\nFounder-approved saved memories:\n" + memoryText : "") + companionContext },
    ...(history ?? []).reverse().map((x: any) => ({ role: x.role, content: x.content })),
    { role: "user", content: prompt },
  ];
  return { conversation_id: id, assistant_label: assistant.label, messages, privacy };
}

async function save(ownerId: string, conversationId: string | null, userMessage: string, assistantMessage: string) {\n  if (!conversationId) return;
  const { error: userError } = await admin.from("adeverse_ai_messages").insert({ conversation_id: conversationId, owner_id: ownerId, role: "user", content: userMessage });
  if (userError) throw new Error("Could not save your message.");
  const { error: assistantError } = await admin.from("adeverse_ai_messages").insert({ conversation_id: conversationId, owner_id: ownerId, role: "assistant", content: assistantMessage });
  if (assistantError) throw new Error("Response arrived but could not be saved to history.");
  await admin.from("adeverse_ai_conversations").update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId).eq("owner_id", ownerId);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed." }, { status: 405 });
  if (!URL || !SERVICE_KEY || !INTERNAL_SECRET) return Response.json({ error: "Memory service is not configured." }, { status: 503 });
  if (req.headers.get("x-adeverse-internal-secret") !== INTERNAL_SECRET) return Response.json({ error: "Unauthorized service request." }, { status: 401 });
  try {
    const body = await req.json();
    if (typeof body?.owner_id !== "string") return Response.json({ error: "Missing owner identity." }, { status: 400 });
    if (body.action === "prepare") {
      if (typeof body.message !== "string" || body.message.length > 12000) return Response.json({ error: "Invalid message." }, { status: 400 });
      return Response.json(await prepare(body.owner_id, body.assistant_key, body.conversation_id ?? null, body.companion_id ?? null, body.message));
    }
    if (body.action === "save") {
      if ((body.conversation_id !== null && typeof body.conversation_id !== "string") || typeof body.user_message !== "string" || typeof body.assistant_message !== "string") return Response.json({ error: "Invalid save request." }, { status: 400 });
      const { data: conversation } = await admin.from("adeverse_ai_conversations").select("id")
        .eq("id", body.conversation_id).eq("owner_id", body.owner_id).maybeSingle();
      if (!conversation) return Response.json({ error: "Conversation not found." }, { status: 404 });
      await save(body.owner_id, body.conversation_id, body.user_message, body.assistant_message);
      return Response.json({ saved: true });
    }
    return Response.json({ error: "Unknown memory action." }, { status: 400 });
  } catch (error) {
    console.error("ADEVERSE AI memory error:", error);
    return Response.json({ error: error instanceof Error ? error.message : "Memory service failed." }, { status: 500 });
  }
});
