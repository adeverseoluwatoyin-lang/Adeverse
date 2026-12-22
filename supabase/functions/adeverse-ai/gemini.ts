import { aiKey, aiUrl } from "./config.ts";

export async function callGemini(contents: Array<{ role: string; parts: Array<{ text: string }> }>, systemInstruction: string, generationConfig: Record<string, unknown> = {}) {
  const response = await fetch(aiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": aiKey! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents,
      generationConfig: { temperature: 0.65, maxOutputTokens: 1800, ...generationConfig },
    }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Gemini API error status:", response.status, JSON.stringify(payload).slice(0, 3000));
    throw new Error(`Gemini API request failed (${response.status}).`);
  }
  return payload;
}
