// LLM provider layer (replaces lib/ai.ts in the Day 14 project).
// LLM_PROVIDER = google (default) | ollama
// EMBEDDING_PROVIDER = google (default) | ollama
import { createGoogle } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { embed, embedMany } from "ai";

const google = createGoogle({ apiKey: process.env.GEMINI_API_KEY });
const ollama = createOpenAICompatible({
  name: "ollama",
  baseURL: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1",
  includeUsage: true,
});

export const model =
  process.env.LLM_PROVIDER === "ollama"
    ? ollama(process.env.OLLAMA_MODEL ?? "qwen3.5:4b")
    : google(process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite");

// Vectors from different embedding models cannot be compared. If you switch this,
// use a new DB_PATH and upload your documents again.
const embeddingModel =
  process.env.EMBEDDING_PROVIDER === "ollama"
    ? ollama.embeddingModel(process.env.OLLAMA_EMBEDDING_MODEL ?? "embeddinggemma")
    : google.embedding("gemini-embedding-001");

export async function embedTexts(texts: string[]) {
  const { embeddings } = await embedMany({ model: embeddingModel, values: texts });
  return embeddings;
}

export async function embedQuery(text: string) {
  return (await embed({ model: embeddingModel, value: text })).embedding;
}
