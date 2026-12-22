// Day 7 - MemoryStore: long-term memory (facts + embeddings) and conversation memory (chat log) in SQLite.
import Database from "better-sqlite3";
import type { Content } from "@google/genai";
import { cosine, type Embedder } from "./embeddings.ts";

export interface Memory { id: number; text: string; importance: number; similarity: number; score: number }
interface Row { id: number; text: string; embedding: string; importance: number; created_at: number }
const DAY = 86_400_000;

export class MemoryStore {
  private db: Database.Database;

  constructor(path: string, private embedder: Embedder) {
    this.db = new Database(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS memories (
        id INTEGER PRIMARY KEY, text TEXT NOT NULL, embedding TEXT NOT NULL, embedder TEXT NOT NULL,
        importance REAL NOT NULL DEFAULT 0.5, created_at INTEGER NOT NULL, last_used INTEGER, uses INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY, role TEXT NOT NULL, content TEXT NOT NULL, created_at INTEGER NOT NULL);`);
  }

  // Rank stored memories against a query. Score = mostly similarity, plus importance and recency.
  private async rank(query: string, k: number, minSim: number): Promise<Memory[]> {
    const [q] = await this.embedder.embed([query]);
    // Only compare vectors made by the SAME embedder: vectors from different models are not comparable.
    const rows = this.db.prepare("SELECT id, text, embedding, importance, created_at FROM memories WHERE embedder = ?")
      .all(this.embedder.name) as Row[];
    const now = Date.now();
    return rows
      .map((r) => {
        const similarity = cosine(q, JSON.parse(r.embedding));
        const recency = Math.exp(-(now - r.created_at) / (30 * DAY)); // fades over ~a month
        return { id: r.id, text: r.text, importance: r.importance, similarity, score: 0.75 * similarity + 0.15 * r.importance + 0.1 * recency };
      })
      .filter((m) => m.similarity >= minSim)
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }

  async add(text: string, importance = 0.5): Promise<{ id: number; duplicate: boolean }> {
    const dup = (await this.rank(text, 1, 0.95))[0]; // near-identical memory already stored? (tune per embedder)
    if (dup) return { id: dup.id, duplicate: true };
    const [emb] = await this.embedder.embed([text]);
    const info = this.db
      .prepare("INSERT INTO memories (text, embedding, embedder, importance, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(text, JSON.stringify(emb), this.embedder.name, importance, Date.now());
    return { id: Number(info.lastInsertRowid), duplicate: false };
  }

  // Real embeddings score even unrelated text fairly high, so their cut-off is higher than the toy one.
  async search(query: string, k = 4, minSim = this.embedder.name.startsWith("toy") ? 0.2 : 0.55): Promise<Memory[]> {
    const hits = await this.rank(query, k, minSim);
    const touch = this.db.prepare("UPDATE memories SET uses = uses + 1, last_used = ? WHERE id = ?");
    for (const h of hits) touch.run(Date.now(), h.id);
    return hits;
  }

  list() { return this.db.prepare("SELECT id, text, importance, uses FROM memories ORDER BY id").all(); }
  forget(id: number) { return this.db.prepare("DELETE FROM memories WHERE id = ?").run(id).changes > 0; }

  // ---- Conversation memory: the raw chat log, so a NEW process can continue the conversation ----
  logTurn(user: string, assistant: string) {
    const ins = this.db.prepare("INSERT INTO messages (role, content, created_at) VALUES (?, ?, ?)");
    ins.run("user", user, Date.now());
    ins.run("assistant", assistant, Date.now());
  }

  recentMessages(n = 8): Content[] {
    const rows = this.db.prepare("SELECT role, content FROM messages ORDER BY id DESC LIMIT ?").all(n).reverse() as { role: string; content: string }[];
    while (rows.length && rows[0].role !== "user") rows.shift(); // history must start with a user message
    return rows.map((r) => ({ role: r.role === "assistant" ? "model" : "user", parts: [{ text: r.content }] }));
  }

  clearMessages() { this.db.exec("DELETE FROM messages"); }
}
