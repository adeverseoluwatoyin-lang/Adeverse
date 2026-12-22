import { createClient } from "npm:@supabase/supabase-js@2";
import { supabaseUrl, anonKey, serviceKey, aiKey } from "./config.ts";
import { callGemini } from "./gemini.ts";
import { corsHeaders, json } from "./http.ts";
import { assistants } from "./assistants.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!supabaseUrl || !anonKey || !serviceKey || !aiKey) {
    return json({ error: "ADEVERSE AI is not configured yet. Configure GEMINI_API_KEY in Supabase Edge Function secrets." }, 503);
  }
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
      const { data: companion, error: companionError } = await admin.from("adeverse_ai_companions").select("id,display_name,companion_type,persona,emotional_state,relationship_stage").eq("id", companionId).eq("owner_id", ownerId).maybeSingle();
      if (companionError || !companion) return json({ error: "Companion not found." }, 404);
      if ((assistantKey === "virtual_girlfriend" && companion.companion_type !== "girlfriend") || (assistantKey === "virtual_friend" && companion.companion_type !== "friend")) return json({ error: "Companion type does not match this assistant." }, 409);
      const { data: companionMemories } = await admin.from("adeverse_ai_companion_memories").select("memory,memory_type").eq("companion_id", companionId).eq("owner_id", ownerId).order("importance", { ascending: false }).order("created_at", { ascending: false }).limit(15);
      companionContext = `\\nYou are playing the fictional character ${companion.display_name}. Character profile: ${JSON.stringify(companion.persona)}. Current emotional state: ${JSON.stringify(companion.emotional_state)}. Relationship stage: ${companion.relationship_stage}. Shared memories: ${(companionMemories ?? []).map((item) => item.memory).join("; ")}. Respond consistently with this character and let emotions evolve naturally from the conversation. Never invent a memory as an established fact.`;
    } else if (companionId) return json({ error: "Companion IDs are only valid for Virtual Friend or Virtual Girlfriend chats." }, 400);
    let conversationId = typeof body?.conversation_id === "string" ? body.conversation_id : null;
    if (conversationId) {
      const { data: existing, error } = await admin.from("adeverse_ai_conversations").select("id, assistant_key").eq("id", conversationId).eq("owner_id", ownerId).maybeSingle();
      if (error || !existing) return json({ error: "Conversation not found." }, 404);
      if (existing.assistant_key !== assistantKey) return json({ error: "This conversation belongs to a different assistant." }, 409);
    } else {
      const title = prompt.replace(/\s+/g, " ").slice(0, 72) || "New conversation";
      const { data: created, error } = await admin.from("adeverse_ai_conversations").insert({ owner_id: ownerId, assistant_key: assistantKey, title }).select("id").single();
      if (error || !created) return json({ error: "Could not create conversation." }, 500);
      conversationId = created.id;
    }
    const { data: recent, error: historyError } = await admin.from("adeverse_ai_messages").select("role, content").eq("conversation_id", conversationId).eq("owner_id", ownerId).order("created_at", { ascending: false }).limit(20);
    if (historyError) return json({ error: "Could not load conversation history." }, 500);
    const { data: memories } = await admin.from("adeverse_ai_memories").select("memory").eq("owner_id", ownerId).order("created_at", { ascending: false }).limit(12);
    const memoryContext = (memories ?? []).map((item) => item.memory).join("\n");
    const messages = [
      { role: "system", content: assistant.instruction + "\nYou are part of ADEVERSE, a private founder-controlled personal digital environment. Keep personal information private. You may use only conversation context and explicit saved memories supplied here. Do not claim to control other departments or perform actions unless an authorised tool actually does so." + (memoryContext ? "\nFounder-approved saved memories:\n" + memoryContext : "") + companionContext },
      ...(recent ?? []).reverse().map((item) => ({ role: item.role, content: item.content })),
      { role: "user", content: prompt },
    ];
    const { error: userSaveError } = await admin.from("adeverse_ai_messages").insert({ conversation_id: conversationId, owner_id: ownerId, role: "user", content: prompt });
    if (userSaveError) return json({ error: "Could not save your message." }, 500);
    const systemInstruction = messages.find((item) => item.role === "system")?.content ?? assistant.instruction;
    const geminiContents = messages.filter((item) => item.role !== "system").map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content }],
    }));
    let payload: any;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 55000);
      try {
        // Keep the provider call bounded by the Edge Function timeout.
        const response = await fetch(aiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": aiKey! },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: geminiContents,
            generationConfig: { temperature: 0.65, maxOutputTokens: 1800 },
          }),
          signal: controller.signal,
        });
        payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          console.error("Gemini API error status:", response.status, JSON.stringify(payload).slice(0, 3000));
          return json({ error: "Gemini could not complete the request. Your message was saved; please retry." }, 502);
        }
      } finally { clearTimeout(timeout); }
    } catch (providerError) {
      if (providerError instanceof Error && providerError.name === "AbortError") {
        return json({ error: "The Gemini request timed out. Please retry." }, 504);
      }
      throw providerError;
    }
    const answer = payload?.candidates?.[0]?.content?.parts?.map((part: any) => part.text ?? "").join("");
    if (typeof answer !== "string" || !answer.trim()) return json({ error: "The AI provider returned an empty response. Please retry." }, 502);
    const { error: answerSaveError } = await admin.from("adeverse_ai_messages").insert({ conversation_id: conversationId, owner_id: ownerId, role: "assistant", content: answer.trim() });
    if (answerSaveError) return json({ error: "The response arrived but could not be saved to history." }, 500);
    await admin.from("adeverse_ai_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId).eq("owner_id", ownerId);
    if (companionId) {
      // A small second model pass lets the companion's emotional state and relationship evolve.
      // If this optional pass fails, the conversation still succeeds and the previous state remains intact.
      try {
        const statePayload = await callGemini(
          [{ role: "user", parts: [{ text: JSON.stringify({ current_state: companionContext, user_message: prompt, character_reply: answer.trim() }) }] }],
          "You are an emotion and continuity evaluator for a fictional adult AI companion. Assess the interaction without pretending the character is human. Return only JSON with keys: mood (one of joyful, calm, curious, affectionate, thoughtful, concerned, sad, frustrated, excited), energy (integer 0-100), trust (integer 0-100), affection (integer 0-100), stress (integer 0-100), relationship_stage (one of new_acquaintance, acquaintance, friend, close_friend, developing_romance, committed_romance), memory (a concise durable shared fact or empty string). Update values gradually; never reward coercion, jealousy, isolation or manipulation. Relationship stage must be gradual and based on repeated mutual interactions, not one message.",
          { temperature: 0.2, maxOutputTokens: 280, responseMimeType: "application/json" },
        );
        {
          const rawState = statePayload?.candidates?.[0]?.content?.parts?.map((part: any) => part.text ?? "").join("");
          const state = typeof rawState === "string" ? JSON.parse(rawState) : null;
          const moods = ["joyful","calm","curious","affectionate","thoughtful","concerned","sad","frustrated","excited"];
          const stages = ["new_acquaintance","acquaintance","friend","close_friend","developing_romance","committed_romance"];
          if (state && moods.includes(state.mood) && stages.includes(state.relationship_stage)) {
            const bounded = (value: unknown) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
            const emotionalState = { mood: state.mood, energy: bounded(state.energy), trust: bounded(state.trust), affection: bounded(state.affection), stress: bounded(state.stress) };
            await admin.from("adeverse_ai_companions").update({ emotional_state: emotionalState, relationship_stage: state.relationship_stage, updated_at: new Date().toISOString() }).eq("id", companionId).eq("owner_id", ownerId);
            if (typeof state.memory === "string" && state.memory.trim().length > 8) {
              await admin.from("adeverse_ai_companion_memories").insert({ owner_id: ownerId, companion_id: companionId, memory: state.memory.trim().slice(0, 3000), memory_type: "shared_experience", importance: 3 });
            }
          }
        }
      } catch (emotionError) {
        console.warn("Companion emotion update skipped:", emotionError);
      }
      await admin.from("adeverse_ai_companion_events").insert({ owner_id: ownerId, companion_id: companionId, event_type: "conversation_turn", event_data: { conversation_id: conversationId, user_message: prompt.slice(0, 500), assistant_response: answer.trim().slice(0, 500) } });
    }
    return json({ conversation_id: conversationId, assistant: assistant.label, answer: answer.trim() });
  } catch (error) {
    console.error("ADEVERSE AI gateway failure:", error);
    return json({ error: error instanceof Error && error.name === "AbortError" ? "The AI request timed out. Please retry." : "Unexpected ADEVERSE AI service error." }, 500);
  }
});
