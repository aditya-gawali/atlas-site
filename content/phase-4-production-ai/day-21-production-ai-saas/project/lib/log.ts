// Structured JSON logs (redacted) and an events table for basic monitoring.
import { db } from "./db";
import { redact } from "./guardrails";

export function log(level: "info" | "warn" | "error", message: string, data: Record<string, unknown> = {}) {
  console[level === "info" ? "log" : level](redact(JSON.stringify({ at: new Date().toISOString(), level, message, ...data })));
}

// Records numbers and tool names only: no prompts, documents or passwords.
export function record(e: { orgId?: number; route: string; status: number; ms: number; tokens?: number; detail?: string }) {
  db.prepare("INSERT INTO events (at, org_id, route, status, ms, tokens, detail) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(Date.now(), e.orgId ?? null, e.route, e.status, e.ms, e.tokens ?? null, e.detail ?? null);
  log(e.status >= 500 ? "error" : "info", "request", e);
}

export function metrics(orgId: number) {
  const since = Date.now() - 24 * 3600 * 1000;
  return db.prepare(`SELECT route, COUNT(*) AS requests, SUM(status >= 400) AS errors,
      ROUND(AVG(ms)) AS avgMs, MAX(ms) AS maxMs, COALESCE(SUM(tokens), 0) AS tokens
    FROM events WHERE org_id = ? AND at > ? GROUP BY route`).all(orgId, since);
}
