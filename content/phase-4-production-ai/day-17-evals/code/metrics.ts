// Day 17 - Turn raw rows into the numbers shown in the report and the regression gate.
import { readFileSync } from "node:fs";
import type { Verdict } from "./judge";

export interface Row {
  model: string; id: string; category: string; question: string; answerable: boolean;
  answer?: string; error?: string; latencyMs?: number; inputTokens?: number; outputTokens?: number;
  hasFacts?: boolean; verdict?: Verdict;
}
export interface Run {
  date: string; judge: string; cases: number; rows: Row[];
  retrieval: { hit1: number; hit3: number; recall3: number; mrr: number; rows: { id: string; rank: number }[] };
}

export const readRun = (path: string): Run => JSON.parse(readFileSync(path, "utf8"));

const rate = (rows: Row[], pass: (r: Row) => boolean) => (rows.length ? rows.filter(pass).length / rows.length : 0);

// A case passes only if it is correct AND invents nothing.
export const passed = (r: Row) => r.verdict?.correctness === "correct" && r.verdict.unsupportedClaims.length === 0;

export function summarise(all: Row[]) {
  const done = all.filter((r) => r.verdict);
  const answerable = done.filter((r) => r.answerable);
  const unanswerable = done.filter((r) => !r.answerable);
  const latencies = done.map((r) => r.latencyMs!).sort((a, b) => a - b);
  const sum = (f: (r: Row) => number) => done.reduce((total, r) => total + f(r), 0);
  return {
    pass: rate(all, passed), // errors count as failures
    correct: rate(answerable, (r) => r.verdict!.correctness === "correct"),
    facts: rate(answerable, (r) => !!r.hasFacts),
    faithful: rate(done, (r) => r.verdict!.unsupportedClaims.length === 0),
    relevant: rate(done, (r) => r.verdict!.relevant),
    abstainedRight: rate(unanswerable, (r) => r.verdict!.abstained),
    falseRefusal: rate(answerable, (r) => r.verdict!.abstained),
    errors: all.length - done.length,
    p50ms: latencies[Math.floor(latencies.length * 0.5)] ?? 0,
    p95ms: latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * 0.95))] ?? 0,
    inputTokens: sum((r) => r.inputTokens ?? 0),
    outputTokens: sum((r) => r.outputTokens ?? 0),
  };
}
