// Day 12 - Model + a tiny local "search tool" over the Day 8 documents.
import "dotenv/config";
import { ChatGoogle } from "@langchain/google/node";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("Missing GEMINI_API_KEY. Add it to your .env file.");

export const model = new ChatGoogle({ model: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite", apiKey, temperature: 0 });

const folder = process.env.DOCS_DIR ?? resolve(import.meta.dirname, "../../Day-08-RAG-Fundamentals/code/docs");
const paragraphs = readdirSync(folder)
  .filter((f) => /\.(md|txt)$/i.test(f))
  .flatMap((file) => readFileSync(join(folder, file), "utf8").split(/\n\s*\n/).map((text) => ({ file, text: text.trim() })))
  .filter((p) => p.text.length > 40);

// Keyword overlap keeps this file short; swap in your Day 9 hybrid search as a stretch goal.
export function searchDocs(query: string, k = 3): string[] {
  const words = new Set(query.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
  return paragraphs
    .map((p) => ({ p, score: [...words].filter((w) => p.text.toLowerCase().includes(w)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((x) => `[${x.p.file}] ${x.p.text}`);
}
