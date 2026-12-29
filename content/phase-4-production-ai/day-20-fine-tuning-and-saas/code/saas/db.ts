// One database, many tenants. Every tenant-owned row carries org_id.
import Database from "better-sqlite3";

export const db = new Database(process.env.DB_PATH ?? "saas.db");
db.pragma("foreign_keys = ON");
db.exec(`
  CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS orgs (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, plan TEXT NOT NULL DEFAULT 'free',
    stripe_customer_id TEXT UNIQUE, stripe_subscription_id TEXT, status TEXT);
  CREATE TABLE IF NOT EXISTS memberships (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    org_id INTEGER NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('owner','admin','member')),
    PRIMARY KEY (user_id, org_id));
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    org_id INTEGER NOT NULL REFERENCES orgs(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
    title TEXT NOT NULL, text TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS usage (org_id INTEGER NOT NULL, month TEXT NOT NULL, questions INTEGER NOT NULL,
    PRIMARY KEY (org_id, month));
  CREATE TABLE IF NOT EXISTS stripe_events (id TEXT PRIMARY KEY, type TEXT NOT NULL);
`);

// Data access for documents. orgId is always a required argument, taken from the session.
export const listDocuments = (orgId: number) =>
  db.prepare("SELECT id, title FROM documents WHERE org_id = ? ORDER BY id").all(orgId) as { id: number; title: string }[];

export const addDocument = (orgId: number, title: string, text: string) =>
  Number(db.prepare("INSERT INTO documents (org_id, title, text) VALUES (?, ?, ?)").run(orgId, title, text).lastInsertRowid);

export const deleteDocument = (orgId: number, id: number) =>
  db.prepare("DELETE FROM documents WHERE id = ? AND org_id = ?").run(id, orgId).changes > 0;

// Toy keyword search (your app uses embeddings). The org filter runs BEFORE ranking.
export function searchDocuments(orgId: number, question: string) {
  const words = question.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
  const docs = db.prepare("SELECT title, text FROM documents WHERE org_id = ?").all(orgId) as { title: string; text: string }[];
  return docs
    .map((d) => ({ ...d, score: words.filter((w) => `${d.title} ${d.text}`.toLowerCase().includes(w)).length }))
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
