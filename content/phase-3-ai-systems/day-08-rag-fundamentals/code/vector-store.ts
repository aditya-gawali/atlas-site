// Day 8 - A tiny vector database in SQLite: chunks + embeddings + where they came from.
import Database from "better-sqlite3";
import { cosine } from "./embeddings.ts";

export interface Hit { doc: string; chunkIndex: number; text: string; score: number }
interface Row { doc: string; chunk_index: number; text: string; embedding: string }

export class VectorStore {
  private db: Database.Database;

  constructor(path: string, private embedderName: string) {
    this.db = new Database(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS documents (name TEXT PRIMARY KEY, hash TEXT NOT NULL, embedder TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS chunks (
        id INTEGER PRIMARY KEY, doc TEXT NOT NULL, chunk_index INTEGER NOT NULL,
        text TEXT NOT NULL, embedding TEXT NOT NULL, embedder TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS idx_chunks_doc ON chunks(doc);`);
  }

  // Skip re-embedding documents whose content AND embedding model are unchanged.
  isUpToDate(name: string, hash: string): boolean {
    const r = this.db.prepare("SELECT hash, embedder FROM documents WHERE name = ?").get(name) as { hash: string; embedder: string } | undefined;
    return !!r && r.hash === hash && r.embedder === this.embedderName;
  }

  // Replace everything we stored for one document, atomically.
  replaceDocument(name: string, hash: string, chunks: { text: string; embedding: number[] }[]) {
    this.db.transaction(() => {
      this.db.prepare("DELETE FROM chunks WHERE doc = ?").run(name);
      const ins = this.db.prepare("INSERT INTO chunks (doc, chunk_index, text, embedding, embedder) VALUES (?, ?, ?, ?, ?)");
      chunks.forEach((c, i) => ins.run(name, i, c.text, JSON.stringify(c.embedding), this.embedderName));
      this.db.prepare("INSERT OR REPLACE INTO documents (name, hash, embedder) VALUES (?, ?, ?)").run(name, hash, this.embedderName);
    })();
  }

  // Brute-force nearest neighbours: fine for thousands of chunks (see Day 7 for when to use an ANN index).
  search(queryEmbedding: number[], k: number): Hit[] {
    const rows = this.db.prepare("SELECT doc, chunk_index, text, embedding FROM chunks WHERE embedder = ?").all(this.embedderName) as Row[];
    return rows
      .map((r) => ({ doc: r.doc, chunkIndex: r.chunk_index, text: r.text, score: cosine(queryEmbedding, JSON.parse(r.embedding)) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }

  stats() {
    const n = (sql: string) => (this.db.prepare(sql).get() as { n: number }).n;
    return { documents: n("SELECT COUNT(*) AS n FROM documents"), chunks: n("SELECT COUNT(*) AS n FROM chunks") };
  }
}
