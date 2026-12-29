// Day 18 - One place that knows about both the hosted and the local model.
import "dotenv/config";
import { createGoogle } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "qwen3.5:4b";
export const HOSTED_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

// Ollama speaks the OpenAI wire format, so the generic adapter is enough. No API key needed.
const ollama = createOpenAICompatible({
  name: "ollama",
  baseURL: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1",
  includeUsage: true, // report token counts when streaming too
});

export const localModel = ollama(OLLAMA_MODEL);

// "Thinking" models are much slower when they reason first. "none" asks them not to.
export const localReasoning = (process.env.LOCAL_REASONING ?? "none") as "none" | "low" | "medium" | "high";

export function hostedModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY. Add it to your .env file.");
  return createGoogle({ apiKey })(HOSTED_MODEL);
}
