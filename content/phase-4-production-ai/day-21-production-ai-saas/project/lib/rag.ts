// RAG with access control: every query is filtered by workspace AND document visibility.
import { extractText, getDocumentProxy } from "unpdf";
import { embedQuery, embedTexts } from "./ai";
import { db } from "./db";
import { redact } from "./guardrails";

type Who = { userId: number; orgId: number };
const VISIBLE = "d.org_id = ? AND (d.visibility = 'org' OR d.owner_id = ?)";

async function pages(file: File): Promise<string[]> {
  if (!file.name.toLowerCase().endsWith(".pdf")) return [await file.text()];
  const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
  return (await extractText(pdf, { mergePages: false })).text;
}

function chunk(text: string, size = 900, overlap = 150) {
  const clean = text.replace(/\s+/g, " ").trim();
  const out: string[] = [];
  for (let start = 0; start < clean.length; start += size - overlap) {
    out.push(clean.slice(start, start + size));
    if (start + size >= clean.length) break;
  }
  return out;
}

export async function ingest(who: Who, file: File, visibility: "org" | "private") {
  // Secrets are removed BEFORE storage, so they never reach the model.
  const chunks = (await pages(file)).flatMap((p, i) => chunk(redact(p)).map((text) => ({ page: i + 1, text })));
  if (!chunks.length) throw new Error("No text found");
  if (chunks.length > 500) throw new Error("Document is too large");
  const vectors: number[][] = [];
  for (let i = 0; i < chunks.length; i += 50) vectors.push(...(await embedTexts(chunks.slice(i, i + 50).map((c) => c.text))));
  db.transaction(() => {
    db.prepare("DELETE FROM documents WHERE owner_id = ? AND name = ?").run(who.userId, file.name);
    const id = db.prepare("INSERT INTO documents (org_id, owner_id, name, visibility) VALUES (?, ?, ?, ?)")
      .run(who.orgId, who.userId, file.name, visibility).lastInsertRowid;
    const insert = db.prepare("INSERT INTO chunks (doc_id, page, text, embedding) VALUES (?, ?, ?, ?)");
    chunks.forEach((c, i) => insert.run(id, c.page, c.text, JSON.stringify(vectors[i])));
  })();
  return chunks.length;
}

export const listDocuments = (who: Who) =>
  db.prepare(`SELECT d.id, d.name, d.visibility FROM documents d WHERE ${VISIBLE} ORDER BY d.name`)
    .all(who.orgId, who.userId) as { id: number; name: string; visibility: string }[];

export const deleteDocument = (who: Who, id: number) =>
  db.prepare("DELETE FROM documents WHERE id = ? AND org_id = ?").run(id, who.orgId).changes > 0;

const cosine = (a: number[], b: number[]) => {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / (Math.sqrt(na * nb) || 1);
};

export async function search(who: Who, query: string, k = 5) {
  const rows = db.prepare(`SELECT c.id, c.page, c.text, c.embedding, d.name FROM chunks c JOIN documents d ON d.id = c.doc_id WHERE ${VISIBLE}`)
    .all(who.orgId, who.userId) as { id: number; page: number; text: string; embedding: string; name: string }[];
  if (!rows.length) return [];
  const q = await embedQuery(query);
  return rows
    .map((r) => ({ r, score: cosine(q, JSON.parse(r.embedding)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map(({ r }) => ({ ref: `S${r.id}`, file: r.name, page: r.page, text: r.text }));
}
