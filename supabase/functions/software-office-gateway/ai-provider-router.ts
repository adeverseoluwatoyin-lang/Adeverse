// Shared AI provider router for software-office-gateway.
// Keeps provider selection, API calls and automatic fallback outside the main handler.

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function runAIProvider(input: {
  prompt: string;
  history?: ChatMessage[];
  provider?: string;
}) {
  const prompt = input.prompt.trim();
  if (!prompt) throw new Error("Enter a question or development task.");

  const requestedProvider = (input.provider || "auto").toLowerCase();
  if (!["auto", "groq", "openrouter"].includes(requestedProvider)) {
    throw new Error("Choose auto, Groq or OpenRouter as the AI provider.");
  }

  const history = (input.history || [])
    .filter((m) => ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .slice(-10);

  const messages = [
    {
      role: "system",
      content: "You are ADESHINA X, a senior software engineering assistant inside ADEVERSE. Give accurate, practical React, TypeScript, Supabase, SQL, GitHub, Vercel, testing and security guidance. Never claim to have inspected a repository, run code, deployed an app, or changed a database unless the tool result proves it. Flag destructive SQL and security risks. Give copy-ready code when useful.",
    },
    ...history,
    { role: "user", content: prompt },
  ];

  const providers = requestedProvider === "auto" ? ["groq", "openrouter"] : [requestedProvider];
  const failures: string[] = [];

  for (const provider of providers) {
    const apiKey = Deno.env.get(provider === "groq" ? "GROQ_API_KEY" : "OPENROUTER_API_KEY");
    if (!apiKey) {
      failures.push(provider + " is not configured.");
      continue;
    }

    const endpoint = provider === "groq"
      ? "https://api.groq.com/openai/v1/chat/completions"
      : "https://openrouter.ai/api/v1/chat/completions";
    const model = provider === "groq"
      ? (Deno.env.get("GROQ_MODEL") || "openai/gpt-oss-120b")
      : (Deno.env.get("OPENROUTER_MODEL") || "openrouter/free");

    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };
    if (provider === "openrouter") {
      headers["HTTP-Referer"] = "https://adeverse.vercel.app";
      headers["X-Title"] = "ADEVERSE Software Development Office";
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({ model, messages, temperature: 0.25 }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const answer = data.choices?.[0]?.message?.content;
        if (answer) {
          return {
            answer,
            provider,
            model: data.model || model,
            fallback_used: requestedProvider === "auto" && provider !== providers[0],
          };
        }
        failures.push(provider + " returned an empty response.");
      } else {
        failures.push(provider + " returned " + response.status + ": " + (data.error?.message || "request failed"));
      }
    } catch (error) {
      failures.push(provider + " request failed: " + (error instanceof Error ? error.message : "network error"));
    }
  }

  throw new Error("No configured AI provider completed the request. " + failures.join(" | "));
}
