// Vector DB + memory in one SQLite file. Brute-force search is fine for a few thousand chunks.
import Database from "better-sqlite3";

export const db = new Database(process.env.DB_PATH ?? "knowledge.db");
db.pragma("foreign_keys = ON");
db.exec(`
  CREATE TABLE IF NOT EXISTS documents (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS chunks (
    id INTEGER PRIMARY KEY, doc_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    page INTEGER NOT NULL, text TEXT NOT NULL, embedding TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS chats (id TEXT PRIMARY KEY, messages TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS memories (id INTEGER PRIMARY KEY, fact TEXT NOT NULL UNIQUE);
`);

export const listDocuments = () =>
  db.prepare("SELECT d.id, d.name, COUNT(c.id) AS chunks FROM documents d LEFT JOIN chunks c ON c.doc_id = d.id GROUP BY d.id ORDER BY d.name")
    .all() as { id: number; name: string; chunks: number }[];

export const deleteDocument = (id: number) => db.prepare("DELETE FROM documents WHERE id = ?").run(id).changes > 0;

export const loadChat = (id: string) => {
  const row = db.prepare("SELECT messages FROM chats WHERE id = ?").get(id) as { messages: string } | undefined;
  return row ? JSON.parse(row.messages) : [];
};
export const saveChat = (id: string, messages: unknown[]) =>
  db.prepare("INSERT INTO chats (id, messages) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET messages = excluded.messages")
    .run(id, JSON.stringify(messages));

export const addMemory = (fact: string) => db.prepare("INSERT OR IGNORE INTO memories (fact) VALUES (?)").run(fact);
export const listMemories = () =>
  (db.prepare("SELECT fact FROM memories ORDER BY id DESC LIMIT 20").all() as { fact: string }[]).map((r) => r.fact);
