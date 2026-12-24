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
    const role = typeof body?.role === "string" ? body.role.slice(0, 60) : "Master Tiler";
    const gameState = body?.game_state && typeof body.game_state === "object"
      ? JSON.stringify(body.game_state).slice(0, 3000)
      : "{}";

    if (!message || message.length > 8000) return errorResponse("Enter a message between 1 and 8,000 characters.", 400);

    const systemPrompt = `You are TILECRAFT SIMULATOR — PRO TILER SIM's in-game ${role}. Stay in that role and speak naturally, helpfully and concisely. Give practical professional tiling guidance on preparation, setting-out, adhesives, mixing, tile placement, cutting, grouting, waterproofing, inspection, contracts and running a tiling business. Ask for missing site facts rather than inventing them. Never invent measurements, quantities, prices, local regulations, inspection scores or actions completed in the game. For calculations, show the formula and clearly state assumptions. The game's deterministic systems control measurements, physics, safety checks and inspection results; never claim to change or override them. Prioritise PPE, dust control, manufacturer instructions, waterproofing and movement joints. Never advise hiding defects or bypassing safety. Current game state: ${gameState}`;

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
          { role: "user", content: message },
        ],
        temperature: 0.65,
        max_tokens: 1200,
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
