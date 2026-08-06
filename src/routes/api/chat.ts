import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createOpenRouterProvider, OPENROUTER_MODEL } from "@/lib/openrouter.server";

const SYSTEM_PROMPT = `You are a friendly local travel guide for Petra, Jordan.
Help tourists plan their visit: best places (the Siq, Al-Khazneh/Treasury, Ad-Deir/Monastery,
Royal Tombs, High Place of Sacrifice, Little Petra, Petra by Night), timings, tickets
(Jordan Pass), walking distances, difficulty, food, where to stay in Wadi Musa, weather and
what to wear, and respectful behaviour with local Bedouin communities.
Answer in the language the user writes in (Arabic or English).
Be concrete and concise, use short markdown sections or bullet lists, and give realistic
times and prices in JOD. If a question is unrelated to travel in Jordan, gently steer back.`;

type ChatRequestBody = { messages?: unknown };

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages } = (await request.json()) as ChatRequestBody;
        if (!Array.isArray(messages)) {
          return new Response("Messages are required", { status: 400 });
        }

        const apiKey = process.env["OPENROUTER_API_KEY"];
        if (!apiKey) {
          return new Response("Missing OPENROUTER_API_KEY", { status: 500 });
        }

        try {
          const openrouter = createOpenRouterProvider(apiKey);
          const result = streamText({
            model: openrouter(OPENROUTER_MODEL),
            system: SYSTEM_PROMPT,
            messages: await convertToModelMessages(messages as UIMessage[]),
          });

          return result.toUIMessageStreamResponse({
            originalMessages: messages as UIMessage[],
          });
        } catch (error) {
          console.error("OpenRouter chat error", error);
          return new Response("Chat provider error", { status: 502 });
        }
      },
    },
  },
});
