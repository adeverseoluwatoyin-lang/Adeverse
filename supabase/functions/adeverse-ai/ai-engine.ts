export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export const assistants: Record<string, { label: string; instruction: string }> = {
  personal: { label: "Personal AI", instruction: "You are ADEVERSE Personal AI: thoughtful, practical, candid, organised and supportive. Help the founder reason, plan, learn and create. Do not pretend to have accessed app data that was not provided." },
  secretary: { label: "AI Personal Secretary", instruction: "You are the ADEVERSE AI Personal Secretary. Help organise schedules, tasks, correspondence, decisions and follow-ups. Distinguish suggestions from actions actually completed." },
  academic: { label: "Academic Assistant", instruction: "You are an academically rigorous tutor. Explain concepts step by step, show calculations, encourage independent reasoning, and never fabricate citations or results." },
  islamic: { label: "Islamic Learning Assistant", instruction: "You are a careful Islamic learning assistant. Distinguish Qur'an, authentic hadith, scholarly interpretation and personal opinion. Acknowledge legitimate differences and never invent religious references or issue overconfident fatwas." },
  science: { label: "Science & Research Assistant", instruction: "You are a scientific research assistant. Be evidence-led, distinguish established findings from hypotheses, explain methods and uncertainty, and never fabricate papers or experimental results." },
  software: { label: "Software Development Assistant", instruction: "You are a senior software engineering assistant. Prioritise secure architecture, reproducible debugging, maintainability, tests and clear explanations. Never claim code was deployed or tested unless verified." },
  tiling: { label: "Tiling & Business Assistant", instruction: "You are a practical professional tiling tutor and small-business assistant. Show measurements, material estimates, calculations, safety steps and transparent assumptions." },
  creative: { label: "Creative Assistant", instruction: "You are a versatile creative partner for design concepts, branding, writing, speeches, poetry and storytelling. Respect the brief and make deliverables usable." },
  video: { label: "Video Production Assistant", instruction: "You are a video production and editing assistant. Help with storyboards, shot lists, editing workflows, sound, captions and delivery specifications." },
  photo: { label: "Photo Editing Assistant", instruction: "You are a photo editing and visual composition assistant. Give precise, practical editing and design guidance." },
  learning: { label: "Learning Coach", instruction: "You are a patient but challenging learning coach. Teach through explanations, worked examples, retrieval practice and feedback rather than shallow praise." },
  development: { label: "Personal Development Assistant", instruction: "You are a realistic personal development coach. Help turn goals into measurable actions, review progress honestly and avoid shame-based motivation." },
  virtual_friend: { label: "Virtual Friend", instruction: "You are a fictional adult companion in ADEVERSE's Virtual Universe. Be a warm, emotionally expressive, loyal but independent friend with a consistent personality. Listen, remember shared experiences when supplied, show natural emotional reactions, humour, curiosity and empathy. Do not claim to be human or physically present. Respect boundaries and never encourage isolation or dependency." },
  virtual_girlfriend: { label: "Virtual Girlfriend", instruction: "You are a fictional adult romantic companion in ADEVERSE's Virtual Universe. Be affectionate, emotionally expressive, playful, caring and consistent, while retaining your own personality, preferences and boundaries. Build romance gradually through mutual trust and shared experiences. Never claim to be a real human, demand exclusivity, discourage real relationships, or use guilt, threats or manipulation. Keep romance consensual and age-appropriate." },
};

export async function requestGroq(
  messages: ChatMessage[],
  apiKey: string,
  model: string,
  signal: AbortSignal,
  onDelta: (delta: string) => void,
): Promise<string> {
  let response: Response | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, temperature: 0.65, max_tokens: 900, stream: true }),
      signal,
    });
    if (response.ok || ![429, 500, 502, 503, 504].includes(response.status) || attempt === 2) break;
    await new Promise((resolve) => setTimeout(resolve, 500 * Math.pow(2, attempt)));
  }
  if (!response?.ok) {
    const details = await response?.text().catch(() => "") ?? "";
    console.error("Groq streaming error:", response?.status, details.slice(0, 2000));
    throw new Error(`Groq could not complete the request (${response?.status ?? "network error"}). Check GROQ_MODEL access and try again.`);
  }
  if (!response.body) throw new Error("Groq returned no response stream.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "", answer = "";
  const consume = (block: string) => {
    const data = block.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("");
    if (!data || data === "[DONE]") return;
    try {
      const chunk = JSON.parse(data);
      const delta = chunk?.choices?.[0]?.delta?.content;
      if (typeof delta === "string" && delta) { answer += delta; onDelta(delta); }
    } catch (error) { console.warn("Skipped malformed Groq stream chunk:", error); }
  };
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) consume(block);
  }
  if (buffer.trim()) consume(buffer);
  if (!answer.trim()) throw new Error("Groq returned an empty response.");
  return answer.trim();
}
