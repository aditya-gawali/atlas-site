// RAG pipeline: extract -> chunk -> embed -> store, and semantic search.
import { extractText, getDocumentProxy } from "unpdf";
import { embedQuery, embedTexts } from "./ai";
import { db } from "./db";

async function extractPages(file: File): Promise<string[]> {
  if (file.name.toLowerCase().endsWith(".pdf")) {
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    const { text } = await extractText(pdf, { mergePages: false });
    return text;
  }
  return [await file.text()];
}

// Roughly 900 characters with 150 overlap, cut at a space when possible.
function chunk(text: string, size = 900, overlap = 150): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  const out: string[] = [];
  for (let start = 0; start < clean.length; ) {
    let end = Math.min(start + size, clean.length);
    const space = clean.lastIndexOf(" ", end);
    if (end < clean.length && space > start + size / 2) end = space;
    out.push(clean.slice(start, end));
    if (end === clean.length) break;
    start = end - overlap;
  }
  return out;
}

export async function ingest(file: File) {
  const chunks = (await extractPages(file)).flatMap((page, i) => chunk(page).map((text) => ({ page: i + 1, text })));
  if (!chunks.length) throw new Error("No text found (scanned PDFs need OCR).");
  if (chunks.length > 500) throw new Error("Document is too large for this learning app.");

  const vectors: number[][] = [];
  for (let i = 0; i < chunks.length; i += 50) vectors.push(...(await embedTexts(chunks.slice(i, i + 50).map((c) => c.text))));

  db.transaction(() => {
    db.prepare("DELETE FROM documents WHERE name = ?").run(file.name); // re-upload replaces
    const docId = db.prepare("INSERT INTO documents (name, created_at) VALUES (?, ?)").run(file.name, Date.now()).lastInsertRowid;
    const insert = db.prepare("INSERT INTO chunks (doc_id, page, text, embedding) VALUES (?, ?, ?, ?)");
    chunks.forEach((c, i) => insert.run(docId, c.page, c.text, JSON.stringify(vectors[i])));
  })();
  return chunks.length;
}

const cosine = (a: number[], b: number[]) => {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / (Math.sqrt(na * nb) || 1);
};

export interface Source { ref: string; file: string; page: number; text: string }

export async function search(query: string, k = 5): Promise<Source[]> {
  const rows = db.prepare("SELECT c.id, c.page, c.text, c.embedding, d.name FROM chunks c JOIN documents d ON d.id = c.doc_id")
    .all() as { id: number; page: number; text: string; embedding: string; name: string }[];
  if (!rows.length) return [];
  const q = await embedQuery(query);
  return rows
    .map((r) => ({ r, score: cosine(q, JSON.parse(r.embedding)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map(({ r }) => ({ ref: `S${r.id}`, file: r.name, page: r.page, text: r.text }));
}
