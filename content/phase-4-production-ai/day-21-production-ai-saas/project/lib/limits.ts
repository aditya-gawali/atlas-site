// Subscription limits (per workspace, per month) and request rate limits (per key, per minute).
import { db } from "./db";

export const PLANS = {
  free: { messages: 50, documents: 5 },
  pro: { messages: 2000, documents: 200 },
} as const;

const month = () => new Date().toISOString().slice(0, 7);

// Counts the message and enforces the limit in ONE statement, so parallel requests cannot slip past.
export function reserveMessage(orgId: number, plan: keyof typeof PLANS): boolean {
  db.prepare("INSERT OR IGNORE INTO usage (org_id, month) VALUES (?, ?)").run(orgId, month());
  return db.prepare("UPDATE usage SET messages = messages + 1 WHERE org_id = ? AND month = ? AND messages < ?")
    .run(orgId, month(), PLANS[plan].messages).changes === 1;
}

export const addTokens = (orgId: number, tokens: number) =>
  db.prepare("UPDATE usage SET tokens = tokens + ? WHERE org_id = ? AND month = ?").run(tokens, orgId, month());

export const getUsage = (orgId: number) =>
  (db.prepare("SELECT messages, tokens FROM usage WHERE org_id = ? AND month = ?").get(orgId, month()) as
    { messages: number; tokens: number } | undefined) ?? { messages: 0, tokens: 0 };

// In memory: correct for ONE server process. Use a shared store (e.g. Redis) for several.
const windows = new Map<string, { start: number; count: number }>();

export function allow(key: string, perMinute: number): boolean {
  const now = Date.now();
  if (windows.size > 10_000) windows.clear();
  const w = windows.get(key);
  if (!w || now - w.start >= 60_000) { windows.set(key, { start: now, count: 1 }); return true; }
  return ++w.count <= perMinute;
}
