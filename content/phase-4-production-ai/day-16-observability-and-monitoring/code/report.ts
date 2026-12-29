// Day 16 - Read traces.jsonl and print tokens, latency, cost and failures.
import { existsSync, readFileSync } from "node:fs";
import { cost } from "./pricing";
import { TRACE_FILE, type Span } from "./tracer";

if (!existsSync(TRACE_FILE)) {
  console.log("No traces yet. Run: npm start");
  process.exit(0);
}

const spans: Span[] = readFileSync(TRACE_FILE, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));

// Nearest-rank percentile: p95 = the value 95% of requests are at or below.
const percentile = (values: number[], p: number) => {
  const sorted = [...values].sort((a, b) => a - b);
  return Math.round(sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)] ?? 0);
};

const groups = Map.groupBy(spans, (s) => `${s.kind}:${s.name}`);
console.table(
  [...groups].map(([key, list]) => {
    const inputTokens = list.reduce((n, s) => n + (s.inputTokens ?? 0), 0);
    const outputTokens = list.reduce((n, s) => n + (s.outputTokens ?? 0), 0);
    const money = list[0].kind === "llm" ? cost(list[0].name, inputTokens, outputTokens) : null;
    return {
      span: key,
      count: list.length,
      errors: list.filter((s) => s.status === "error").length,
      p50ms: percentile(list.map((s) => s.ms), 50),
      p95ms: percentile(list.map((s) => s.ms), 95),
      inputTokens,
      outputTokens,
      cost: money === null ? "n/a" : money.toFixed(6),
    };
  }),
);

console.log("\nFailures (latest 10):");
for (const s of spans.filter((x) => x.status === "error").slice(-10)) {
  console.log(`  ${s.time}  ${s.kind}:${s.name}  trace ${s.traceId.slice(0, 8)}  ${s.error}`);
}
