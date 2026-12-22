export async function loadCompanionContext(admin: any, ownerId: string, companionId: string, assistantKey: string): Promise<string | Response> {
  const { data: companion, error } = await admin.from("adeverse_ai_companions")
    .select("id,display_name,companion_type,persona,emotional_state,relationship_stage")
    .eq("id", companionId).eq("owner_id", ownerId).maybeSingle();
  if (error || !companion) return new Response(JSON.stringify({ error: "Companion not found." }), { status: 404, headers: { "Content-Type": "application/json" } });
  if ((assistantKey === "virtual_girlfriend" && companion.companion_type !== "girlfriend") ||
      (assistantKey === "virtual_friend" && companion.companion_type !== "friend")) {
    return new Response(JSON.stringify({ error: "Companion type does not match this assistant." }), { status: 409, headers: { "Content-Type": "application/json" } });
  }
  const { data: memories } = await admin.from("adeverse_ai_companion_memories")
    .select("memory,memory_type").eq("companion_id", companionId).eq("owner_id", ownerId)
    .order("importance", { ascending: false }).order("created_at", { ascending: false }).limit(15);
  return `\nYou are playing the fictional character ${companion.display_name}. Character profile: ${JSON.stringify(companion.persona)}. Current emotional state: ${JSON.stringify(companion.emotional_state)}. Relationship stage: ${companion.relationship_stage}. Shared memories: ${(memories ?? []).map((item: any) => item.memory).join("; ")}. Respond consistently with this character and let emotions evolve naturally from the conversation. Never invent a memory as an established fact.`;
}

export async function getConversationHistory(admin: any, ownerId: string, conversationId: string) {
  const { data, error } = await admin.from("adeverse_ai_messages").select("role, content")
    .eq("conversation_id", conversationId).eq("owner_id", ownerId)
    .order("created_at", { ascending: false }).limit(10);
  if (error) throw new Error("Could not load conversation history.");
  return (data ?? []).reverse();
}

export async function getSavedMemories(admin: any, ownerId: string): Promise<string> {
  const { data } = await admin.from("adeverse_ai_memories").select("memory")
    .eq("owner_id", ownerId).order("created_at", { ascending: false }).limit(12);
  return (data ?? []).map((item: any) => item.memory).join("\n");
}

export async function saveChatMessage(admin: any, conversationId: string, ownerId: string, role: "user" | "assistant", content: string) {
  const { error } = await admin.from("adeverse_ai_messages").insert({ conversation_id: conversationId, owner_id: ownerId, role, content });
  if (error) throw new Error(role === "user" ? "Could not save your message." : "Response arrived but could not be saved to history.");
}

export async function touchConversation(admin: any, conversationId: string, ownerId: string) {
  await admin.from("adeverse_ai_conversations").update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId).eq("owner_id", ownerId);
}
