// Day 9 - Heading-aware chunking with overlap, metadata and a contextual header on every chunk.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Embedder } from "./embeddings.ts";

export interface Item {
  id: number; doc: string; section: string; department: string; year: number;
  text: string;       // what the LLM reads
  indexText: string;  // what we search: "Title > Section: text"
  embedding: number[];
}

// Very small "frontmatter" reader for lines like  department: hr  between --- markers.
function parseDoc(raw: string) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  const meta = Object.fromEntries((m?.[1] ?? "").split(/\r?\n/).map((l) => l.split(":").map((s) => s.trim())));
  return { department: meta.department ?? "general", year: Number(meta.year ?? 0), body: raw.slice(m?.[0].length ?? 0) };
}

// Split by "## " sections first, then pack sentences up to `size` characters with `overlap` carried over.
export function chunkDoc(body: string, size = 400, overlap = 60) {
  const title = body.match(/^# (.+)$/m)?.[1].trim() ?? "";
  const out: { section: string; text: string; indexText: string }[] = [];
  for (const block of body.split(/^(?=## )/m)) {
    const section = block.match(/^## (.+)$/m)?.[1].trim() ?? title;
    const content = block.replace(/^#{1,2} .+$/gm, "").replace(/\s+/g, " ").trim();
    if (!content) continue;
    const push = (text: string) => out.push({ section, text, indexText: `${title} > ${section}: ${text}` });
    let cur = "";
    for (const sentence of content.split(/(?<=[.!?])\s+/)) {
      if (cur && cur.length + sentence.length + 1 > size) {
        push(cur);
        const tail = overlap ? cur.slice(-overlap) : "";
        cur = tail.slice(tail.indexOf(" ") + 1); // start the overlap on a word boundary
      }
      cur = cur ? `${cur} ${sentence}` : sentence;
    }
    if (cur) push(cur);
  }
  return out;
}

// Load a folder of .md files into embedded chunks (used by both ingest.ts and eval.ts).
export async function loadItems(folder: string, embedder: Embedder, size = 400, overlap = 60): Promise<Item[]> {
  const items: Omit<Item, "embedding">[] = [];
  for (const doc of readdirSync(folder).filter((f) => f.endsWith(".md")).sort()) {
    const { department, year, body } = parseDoc(readFileSync(join(folder, doc), "utf8"));
    for (const c of chunkDoc(body, size, overlap)) items.push({ id: items.length + 1, doc, department, year, ...c });
  }
  const vectors: number[][] = [];
  for (let i = 0; i < items.length; i += 32) {
    vectors.push(...(await embedder.embed(items.slice(i, i + 32).map((c) => c.indexText))));
  }
  return items.map((c, i) => ({ ...c, embedding: vectors[i] }));
}
