// All data lives in one SQLite file. Every business table carries org_id (tenant isolation).
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const path = process.env.DB_PATH ?? "data/app.db";
mkdirSync(dirname(path), { recursive: true });

export const db = new Database(path);
db.pragma("busy_timeout = 5000");
db.pragma("foreign_keys = ON");
db.exec(`
  CREATE TABLE IF NOT EXISTS orgs (id INTEGER PRIMARY KEY, name TEXT NOT NULL, plan TEXT NOT NULL DEFAULT 'free', stripe_customer TEXT);
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES orgs(id), email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('owner','member')));
  CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES orgs(id), owner_id INTEGER NOT NULL REFERENCES users(id),
    name TEXT NOT NULL, visibility TEXT NOT NULL CHECK (visibility IN ('org','private')), UNIQUE (owner_id, name));
  CREATE TABLE IF NOT EXISTS chunks (
    id INTEGER PRIMARY KEY, doc_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    page INTEGER NOT NULL, text TEXT NOT NULL, embedding TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS chats (id TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id), messages TEXT NOT NULL, PRIMARY KEY (id, user_id));
  CREATE TABLE IF NOT EXISTS usage (org_id INTEGER NOT NULL, month TEXT NOT NULL, messages INTEGER NOT NULL DEFAULT 0, tokens INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (org_id, month));
  CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, org_id INTEGER, route TEXT NOT NULL, status INTEGER NOT NULL, ms INTEGER NOT NULL, tokens INTEGER, detail TEXT);
`);
