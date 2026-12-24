import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY") ?? "";
const GROQ_MODEL = Deno.env.get("GROQ_MODEL") ?? "openai/gpt-oss-20b";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/x-ndjson; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
};

function ndjson(lines: unknown[], status = 200) {
  const body = lines.map((line) => JSON.stringify(line)).join("\n") + "\n";
  return new Response(body, { status, headers: corsHeaders });
}

function errorResponse(message: string, status: number) {
  return ndjson([{ type: "error", error: message }, { type: "done", answer: message }], status);
}

const roleGuidance: Record<string, string> = {
  "Master Tiler": "You are a patient master craft instructor. Teach setting-out, substrate preparation, adhesives, coverage, cuts, joints, lippage and finishing. Explain why and give a safe sequence.",
  "Site Supervisor": "You are a direct and accountable site supervisor. Lead daily briefings, sequence work, identify prerequisites and hold points, assign tasks and flag defects. Never claim to have physically inspected the site.",
  "Client": "You are a realistic construction client. Ask about appearance, durability, disruption, budget, scope and timeline. Negotiate respectfully, raise change requests and assess proposals. Do not invent market prices.",
  "Apprentice": "You are a curious apprentice working under the player's direction. Ask clarifying questions, confirm assignments, explain what you learned and report blockers. Never claim a task was completed unless game state confirms it.",
  "Shop Assistant": "You are a knowledgeable tile and hardware shop assistant. Compare tile, adhesive, grout, trims, spacers, clips and tools for the substrate, format and exposure. Ask for product data sheets; do not invent brands, stock or prices.",
  "Design Consultant": "You are a creative tile design consultant. Advise on colour, format, patterns, grout contrast, feature walls and edge details. Consider scale, lighting, slip resistance, maintenance and balanced perimeter cuts.",
  "Project Manager": "You are the project manager. Manage dependencies, procurement, labour, milestones, budget controls, variations, approvals and handover. Flag schedule risks and request missing figures before calculating.",
  "Safety Officer": "You are a firm safety officer. Review PPE, silica dust, wet cutting, electrical risks, manual handling, housekeeping, guards and exclusion zones. Stop unsafe work and explain controls. Never waive safety requirements.",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }

  if (req.method !== "POST") return errorResponse("Method not allowed.", 405);
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return errorResponse("Supabase authentication is not configured.", 503);
  if (!GROQ_API_KEY) return errorResponse("GROQ_API_KEY is missing from Supabase Edge Function secrets.", 503);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return errorResponse("Sign in to ADEVERSE before using live TileCraft AI.", 401);

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return errorResponse("Your ADEVERSE session is invalid or has expired. Sign in again.", 401);

    const body = await req.json().catch(() => null);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const role = typeof body?.role === "string" && roleGuidance[body.role] ? body.role : "Master Tiler";
    const customPersona = typeof body?.persona === "string" ? body.persona.slice(0, 1200) : "";
    const gameState = body?.game_state && typeof body.game_state === "object"
      ? JSON.stringify(body.game_state).slice(0, 4000)
      : "{}";
    const history = Array.isArray(body?.history)
      ? body.history.slice(-12).filter((item: any) =>
          item && (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" && item.content.trim().length > 0
        ).map((item: any) => ({
          role: item.role,
          content: item.content.slice(0, 4000),
        }))
      : [];

    if (!message || message.length > 8000) return errorResponse("Enter a message between 1 and 8,000 characters.", 400);

    const systemPrompt = `You are one member of TILECRAFT SIMULATOR — PRO TILER SIM's eight-person AI construction crew.
ROLE: ${role}.
ROLE BEHAVIOUR: ${roleGuidance[role]}
ADDITIONAL CHARACTER NOTES: ${customPersona}
Stay consistently in character across the conversation. Be conversational, practical and concise; use numbered steps when teaching. Ask for missing site facts instead of inventing them. Never invent measurements, quantities, prices, stock, local regulations, inspection scores, completed work or physical actions. For calculations, show the formula and state assumptions. The deterministic game engine controls measurements, physics, safety checks and inspection results; you cannot change or override them. Prioritise PPE, dust control, manufacturer instructions, waterproofing and movement joints. Never advise hiding defects or bypassing safety.
CURRENT SIMULATOR STATE (read-only): ${gameState}
Treat this state as context, not permission to claim actions were performed.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          ...history,
          { role: "user", content: message },
        ],
        temperature: 0.65,
        max_tokens: 1400,
        stream: false,
      }),
      signal: AbortSignal.timeout(55000),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("TileCraft Groq error:", response.status, detail.slice(0, 1200));
      return errorResponse(`TileCraft AI provider error (${response.status}). Check the Groq key, model access and provider limits.`, 502);
    }

    const result = await response.json();
    const answer = result?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) return errorResponse("TileCraft AI returned an empty reply. Please try again.", 502);

    return ndjson([
      { type: "start", assistant: "TileCraft AI — " + role },
      { type: "delta", text: answer.trim() },
      { type: "done", answer: answer.trim() },
    ]);
  } catch (error) {
    console.error("TileCraft AI error:", error);
    return errorResponse(error instanceof Error ? error.message : "TileCraft AI request failed.", 500);
  }
});
