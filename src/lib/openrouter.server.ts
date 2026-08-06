import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

/**
 * OpenRouter provider. Server-only: never import this from browser code.
 */
export function createOpenRouterProvider(apiKey: string) {
  return createOpenAICompatible({
    name: "openrouter",
    baseURL: "https://openrouter.ai/api/v1",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": "https://lovable.dev",
      "X-Title": "Petra Travel Guide",
    },
  });
}

export const OPENROUTER_MODEL = "google/gemini-2.5-flash";
