// LLM provider layer: the only file that knows we use Gemini.
import { createGoogle } from "@ai-sdk/google";
import { embed, embedMany } from "ai";

const google = createGoogle({ apiKey: process.env.GEMINI_API_KEY });
export const model = google(process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite");
const embeddingModel = google.embedding("gemini-embedding-001");

export async function embedTexts(texts: string[]) {
  const { embeddings } = await embedMany({ model: embeddingModel, values: texts });
  return embeddings;
}

export async function embedQuery(text: string) {
  return (await embed({ model: embeddingModel, value: text })).embedding;
}
