// Day 8 - INGESTION: Documents -> Chunks -> Embeddings -> Vector DB.
// Usage:  npx tsx ingest.ts [docs-folder]      (default folder: ./docs)
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chunkText } from "./chunker.ts";
import { getEmbedder } from "./embeddings.ts";
import { VectorStore } from "./vector-store.ts";

const folder = process.argv[2] ?? "docs";
const embedder = getEmbedder();
const store = new VectorStore(process.env.RAG_DB ?? "rag.db", embedder.name);
console.log(`embedder: ${embedder.name}  folder: ${folder}`);

// 1) LOAD: read every .md / .txt file (PDFs and web pages need a parser first: see the notes).
const files = readdirSync(folder).filter((f) => /\.(md|txt)$/i.test(f));
if (!files.length) { console.log("No .md or .txt files found."); process.exit(1); }

for (const file of files) {
  const text = readFileSync(join(folder, file), "utf8");
  const hash = createHash("sha1").update(text).digest("hex");
  if (store.isUpToDate(file, hash)) { console.log(`skip   ${file} (unchanged)`); continue; }

  // 2) CHUNK
  const chunks = chunkText(text);

  // 3) EMBED (in batches, because embedding APIs limit the batch size)
  const vectors: number[][] = [];
  for (let i = 0; i < chunks.length; i += 32) {
    vectors.push(...(await embedder.embed(chunks.slice(i, i + 32).map((c) => c.text))));
  }

  // 4) STORE
  store.replaceDocument(file, hash, chunks.map((c, i) => ({ text: c.text, embedding: vectors[i] })));
  console.log(`ingest ${file}: ${chunks.length} chunks, ${text.length} characters`);
}

console.log("done:", store.stats());
