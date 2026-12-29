// The only file that knows the provider. The key is read on the server only.
import { createGoogle } from "@ai-sdk/google";
import { embed, embedMany } from "ai";

const google = createGoogle({ apiKey: process.env.GEMINI_API_KEY });
export const model = google(process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite");
const embeddingModel = google.embedding("gemini-embedding-001");

// The SDK retries temporary failures; the timeout stops a request hanging forever.
const options = () => ({ maxRetries: 3, abortSignal: AbortSignal.timeout(60_000) });

export const embedTexts = async (values: string[]) => (await embedMany({ model: embeddingModel, values, ...options() })).embeddings;
export const embedQuery = async (value: string) => (await embed({ model: embeddingModel, value, ...options() })).embedding;
