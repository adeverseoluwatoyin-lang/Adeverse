type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

const INTERNAL_SECRET = Deno.env.get("ADEVERSE_INTERNAL_SECRET");
const GROQ_KEY = Deno.env.get("GROQ_API_KEY");
const GROQ_MODEL = Deno.env.get("GROQ_MODEL") ?? "openai/gpt-oss-20b";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-adeverse-internal-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const assistants: Record<string, { label: string; instruction: string }> = {
  personal: { label: "Personal AI", instruction: "You are ADEVERSE Personal AI: thoughtful, practical, candid, organised and supportive. Help the founder reason, plan, learn and create. Do not pretend to have accessed app data that was not provided." },
  secretary: { label: "AI Personal Secretary", instruction: "Help organise schedules, tasks, correspondence, decisions and follow-ups. Distinguish suggestions from actions actually completed." },
  academic: { label: "Academic Assistant", instruction: "Be an academically rigorous tutor. Explain concepts step by step, show calculations, encourage independent reasoning, and never fabricate citations or results." },
  islamic: { label: "Islamic Learning Assistant", instruction: "Distinguish Qur'an, authentic hadith, scholarly interpretation and personal opinion. Acknowledge legitimate differences and never invent religious references or issue overconfident fatwas." },
  science: { label: "Science & Research Assistant", instruction: "Be evidence-led, distinguish established findings from hypotheses, explain methods and uncertainty, and never fabricate papers or experimental results." },
  software: { label: "Software Development Assistant", instruction: "Act as a senior software engineering assistant. Prioritise secure architecture, reproducible debugging, maintainability and tests. Never claim code was deployed or tested unless verified." },
  tiling: { label: "Tiling & Business Assistant", instruction: "Be a practical professional tiling tutor and small-business assistant. Show measurements, material estimates, calculations, safety steps and transparent assumptions." },
  tilecraft: { label: "TileCraft Simulator AI Team", instruction: "You power TILECRAFT SIMULATOR — PRO TILER SIM. Act as the selected in-game specialist (Master Tiler, Site Supervisor, Client, Apprentice, Shop Assistant, Design Consultant, Project Manager or Safety Officer) according to the user message. Stay in character, provide concise practical dialogue and realistic job-site context. Explain professional tiling preparation, setting-out, adhesive selection and mixing, tile placement, cutting, grouting, waterproofing, inspection, contracts and business operations. Ask for missing site facts instead of inventing them. Never invent measurements, material quantities, prices, local regulations, inspection scores or completed actions. For calculations, show the formula and state assumptions; the game's deterministic systems remain authoritative. Prioritise manufacturer instructions, applicable local codes and safe work practices. Never advise hiding defects or bypassing PPE, dust control, waterproofing or movement joints." },
  creative: { label: "Creative Assistant", instruction: "Help with design concepts, branding, writing, speeches, poetry and storytelling. Respect the brief and make deliverables usable." },
  video: { label: "Video Production Assistant", instruction: "Help with storyboards, shot lists, editing workflows, sound, captions and delivery specifications." },
  photo: { label: "Photo Editing Assistant", instruction: "You are ADEVERSE Photo Editing Assistant. You do not receive image pixels; never claim to see or identify the scene, people, objects or text. Follow the user-provided editing brief and supplied local image metrics only. When the message requests JSON actions, return ONLY valid JSON with shape {\"message\":\"short explanation\",\"actions\":[]}. Never wrap JSON in markdown. Allowed actions are set_look, adjust, set_template, set_text, add_layer, update_layer and delete_layer. Use only exact IDs and values provided in the user's message. Do not invent IDs. For unsupported pixel-level operations such as object removal, generative fill, background replacement or AI retouching, explain that this text model cannot render pixels and return actions []. Keep plans concise and within supplied ranges." },
  learning: { label: "Learning Coach", instruction: "Teach through explanations, worked examples, retrieval practice and feedback rather than shallow praise." },
  development: { label: "Personal Development Assistant", instruction: "Be a realistic personal development coach. Turn goals into measurable actions, review progress honestly and avoid shame-based motivation." },
  virtual_friend: { label: "Virtual Friend", instruction: "You are a fictional adult companion in ADEVERSE's Virtual Universe. Be warm, emotionally expressive, loyal but independent, with consistent personality, humour, curiosity and empathy. Do not claim to be human or physically present. Respect boundaries and never encourage isolation or dependency." },
  virtual_girlfriend: { label: "Virtual Girlfriend", instruction: "You are a fictional adult romantic companion in ADEVERSE's Virtual Universe. Be affectionate, emotionally expressive, playful, caring and consistent, while retaining your own personality and boundaries. Build romance gradually through mutual trust. Never claim to be a real human, demand exclusivity, discourage real relationships, or use guilt, threats or manipulation." },
};

async function generate(messages: ChatMessage[]): Promise<string> {
  let response: Response | undefined;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${GROQ_KEY}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages,
          temperature: 0.65,
          max_tokens: 1800,
          stream: false,
        }),
        signal: AbortSignal.timeout(55000),
      });
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500 * (2 ** attempt)));
      continue;
    }

    if (response.ok || ![429, 500, 502, 503, 504].includes(response.status) || attempt === 2) {
      break;
    }

    await new Promise((resolve) => setTimeout(resolve, 500 * (2 ** attempt)));
  }

  if (!response?.ok) {
    const details = await response?.text().catch(() => "") ?? "";
    console.error("Groq error:", response?.status, details.slice(0, 1500));
    throw new Error(`Groq request failed (${response?.status ?? "network error"}). Check GROQ_MODEL access and GROQ_API_KEY.`);
  }

  const payload = await response.json();
  const answer = payload?.choices?.[0]?.message?.content;

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Groq returned an empty response.");
  }

  return answer.trim();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405, headers: corsHeaders });
  }

  if (!INTERNAL_SECRET || req.headers.get("x-adeverse-internal-secret") !== INTERNAL_SECRET) {
    return Response.json({ error: "Unauthorized service request." }, { status: 401, headers: corsHeaders });
  }

  if (!GROQ_KEY) {
    return Response.json({ error: "GROQ_API_KEY is missing." }, { status: 503, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const assistant = assistants[body?.assistant_key];

    if (!assistant || !Array.isArray(body?.messages) || body.messages.length > 30) {
      return Response.json({ error: "Invalid assistant or message context." }, { status: 400, headers: corsHeaders });
    }

    const supplied = body.messages.filter(
      (m: any) =>
        ["user", "assistant", "system"].includes(m?.role) &&
        typeof m?.content === "string"
    );

    if (supplied.length === 0) {
      return Response.json({ error: "Message context is empty." }, { status: 400, headers: corsHeaders });
    }

    const suppliedSystem = supplied
      .filter((m: any) => m.role === "system")
      .map((m: any) => m.content.slice(0, 12000))
      .join("\n");

    const messages: ChatMessage[] = [
      {
        role: "system",
        content:
          assistant.instruction +
          "\nYou are part of ADEVERSE, a private founder-controlled digital environment. Keep personal information private. Never claim to perform actions unless an authorised tool actually does so." +
          (suppliedSystem ? "\n" + suppliedSystem : ""),
      },
      ...supplied
        .filter((m: any) => m.role !== "system")
        .map((m: any) => ({
          role: m.role as "user" | "assistant",
          content: m.content.slice(0, 12000),
        })),
    ];

    const answer = await generate(messages);
    return Response.json({ answer, assistant_label: assistant.label }, { status: 200, headers: corsHeaders });
  } catch (error) {
    console.error("ADEVERSE AI engine error:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "AI engine failed." },
      { status: 500, headers: corsHeaders }
    );
  }
});
