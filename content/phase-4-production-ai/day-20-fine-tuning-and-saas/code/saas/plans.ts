// Subscription tiers, monthly usage limits and short-term rate limiting.
import { HttpError } from "./auth.js";
import { db } from "./db.js";

export type Plan = "free" | "pro" | "business";

export const PLANS: Record<Plan, { questions: number; documents: number }> = {
  free: { questions: Number(process.env.FREE_QUESTIONS ?? 20), documents: 3 },
  pro: { questions: 500, documents: 100 },
  business: { questions: 5000, documents: 1000 },
};

export const getPlan = (orgId: number) => (db.prepare("SELECT plan FROM orgs WHERE id = ?").get(orgId) as { plan: Plan }).plan;

const month = () => new Date().toISOString().slice(0, 7); // UTC, e.g. 2026-12

// One SQL statement checks and counts, so two parallel requests cannot both take the last slot.
export function useQuestion(orgId: number) {
  const limit = PLANS[getPlan(orgId)].questions;
  const { changes } = db.prepare(`INSERT INTO usage (org_id, month, questions) SELECT ?, ?, 1 WHERE ? > 0
    ON CONFLICT (org_id, month) DO UPDATE SET questions = questions + 1 WHERE questions < ?`).run(orgId, month(), limit, limit);
  if (!changes) throw new HttpError(402, "Monthly question limit reached. Upgrade your plan.");
}

// Give the question back if the model call failed.
export const refundQuestion = (orgId: number) =>
  db.prepare("UPDATE usage SET questions = questions - 1 WHERE org_id = ? AND month = ? AND questions > 0").run(orgId, month());

export function usageFor(orgId: number) {
  const row = db.prepare("SELECT questions FROM usage WHERE org_id = ? AND month = ?").get(orgId, month()) as { questions: number } | undefined;
  const plan = getPlan(orgId);
  return { plan, used: row?.questions ?? 0, limit: PLANS[plan].questions };
}

export function checkDocumentLimit(orgId: number) {
  const { total } = db.prepare("SELECT COUNT(*) AS total FROM documents WHERE org_id = ?").get(orgId) as { total: number };
  if (total >= PLANS[getPlan(orgId)].documents) throw new HttpError(402, "Document limit reached. Upgrade your plan.");
}

// Token bucket: holds `capacity` tokens and refills steadily. Allows short bursts, stops floods.
// Kept in memory, so it only works with ONE server process. Use Redis or similar for several.
const buckets = new Map<string, { tokens: number; at: number }>();

export function rateLimit(key: string, capacity = 10, perMinute = 10) {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { tokens: capacity, at: now };
  bucket.tokens = Math.min(capacity, bucket.tokens + ((now - bucket.at) / 60_000) * perMinute);
  bucket.at = now;
  buckets.set(key, bucket);
  if (bucket.tokens < 1) throw new HttpError(429, "Too many requests. Try again shortly.");
  bucket.tokens -= 1;
}
