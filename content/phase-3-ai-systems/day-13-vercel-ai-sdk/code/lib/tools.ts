// Tools run on the server. This one is the "RAG backend": a keyword search over the Day 8 documents.
import { tool } from "ai";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { z } from "zod";

const folder = process.env.DOCS_DIR ?? resolve(process.cwd(), "../../Day-08-RAG-Fundamentals/code/docs");

function search(query: string) {
  const words = query.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
  return readdirSync(folder)
    .filter((f) => /\.(md|txt)$/i.test(f))
    .flatMap((file) => readFileSync(join(folder, file), "utf8").split(/\n\s*\n/).map((text) => ({ file, text })))
    .map((p) => ({ ...p, score: words.filter((w) => p.text.toLowerCase().includes(w)).length }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ file, text }) => ({ file, text }));
}

export const tools = {
  searchDocs: tool({
    description: "Search company policy documents. Use for any question about leave, expenses or remote work.",
    inputSchema: z.object({ query: z.string() }),
    execute: async ({ query }) => search(query),
  }),
};
