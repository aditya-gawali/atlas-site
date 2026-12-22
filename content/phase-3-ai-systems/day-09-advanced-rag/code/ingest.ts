// Day 9 - Ingest ./docs into rag.db.  Usage: npx tsx ingest.ts
// Knobs: CHUNK_SIZE (characters, default 400), CHUNK_OVERLAP (default 60)
import { loadItems } from "./chunker.ts";
import { getEmbedder } from "./embeddings.ts";
import { Store } from "./store.ts";

const embedder = getEmbedder();
const size = Number(process.env.CHUNK_SIZE ?? 400);
const overlap = Number(process.env.CHUNK_OVERLAP ?? 60);

const items = await loadItems("docs", embedder, size, overlap);
new Store(process.env.RAG_DB ?? "rag.db").replaceAll(items, embedder.name);

console.log(`embedder=${embedder.name} size=${size} overlap=${overlap}`);
console.table(items.map((i) => ({ id: i.id, doc: i.doc, section: i.section, dept: i.department, year: i.year, chars: i.text.length })));
