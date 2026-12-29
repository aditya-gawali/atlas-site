// Day 11 - Model integrations: the only file that knows which provider we use.
import "dotenv/config";
import { ChatGoogle } from "@langchain/google/node";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("Missing GEMINI_API_KEY. Add it to your .env file.");

export const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

// Swap provider here (e.g. ChatOpenAI, ChatAnthropic): the rest of the code stays the same.
export const chatModel = new ChatGoogle({ model: MODEL, apiKey, temperature: 0 });
export const embeddings = new GoogleGenerativeAIEmbeddings({ model: "gemini-embedding-001", apiKey });
