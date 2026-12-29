// Day 17 - Write report.md from results/latest.json.
import { writeFileSync } from "node:fs";
import { PRICING, RESULTS_DIR } from "./config";
import { passed, readRun, summarise } from "./metrics";

const run = readRun(`${RESULTS_DIR}/latest.json`);
const models = [...new Set(run.rows.map((r) => r.model))];
const stats = models.map((m) => summarise(run.rows.filter((r) => r.model === m)));
const pct = (n: number) => `${(n * 100).toFixed(0)}%`;
const row = (label: string, values: (string | number)[]) => `| ${label} | ${values.join(" | ")} |`;
const header = (first: string) => [row(first, models), row("---", models.map(() => "---"))];

const cost = (model: string, input: number, output: number) => {
  const price = PRICING[model];
  return price ? `$${((input * price.input + output * price.output) / 1e6).toFixed(4)}` : "set PRICING";
};

const lines = [
  "# Evaluation report",
  "",
  `Date: ${run.date} · Cases: ${run.cases} · Judge: ${run.judge}`,
  "",
  "## Retrieval (same for every model)",
  "",
  "| Hit@1 | Hit@3 | Recall@3 | MRR |",
  "|---|---|---|---|",
  `| ${pct(run.retrieval.hit1)} | ${pct(run.retrieval.hit3)} | ${pct(run.retrieval.recall3)} | ${run.retrieval.mrr.toFixed(2)} |`,
  "",
  "## Model comparison",
  "",
  ...header("Metric"),
  row("Pass (correct and faithful)", stats.map((s) => pct(s.pass))),
  row("Correct (answerable)", stats.map((s) => pct(s.correct))),
  row("Required facts present", stats.map((s) => pct(s.facts))),
  row("Faithful", stats.map((s) => pct(s.faithful))),
  row("Relevant", stats.map((s) => pct(s.relevant))),
  row("Correct abstention", stats.map((s) => pct(s.abstainedRight))),
  row("False refusal", stats.map((s) => pct(s.falseRefusal))),
  row("Errors", stats.map((s) => s.errors)),
  row("Latency p50 / p95 (ms)", stats.map((s) => `${s.p50ms} / ${s.p95ms}`)),
  row("Tokens in / out", stats.map((s) => `${s.inputTokens} / ${s.outputTokens}`)),
  row("Answer cost (judge excluded)", stats.map((s, i) => cost(models[i], s.inputTokens, s.outputTokens))),
  "",
  "## Failures (read every one)",
  "",
];

for (const r of run.rows.filter((x) => !passed(x))) {
  const rank = run.retrieval.rows.find((x) => x.id === r.id)?.rank;
  lines.push(`### ${r.id} · ${r.model} · ${r.category}`, "", `**Q:** ${r.question}`, "");
  lines.push(`**Answer:** ${r.answer ?? r.error}`, "");
  if (r.verdict) lines.push(`**Judge:** ${r.verdict.correctness}. ${r.verdict.reason}`, "");
  if (r.verdict?.unsupportedClaims.length) lines.push(`**Unsupported:** ${r.verdict.unsupportedClaims.join("; ")}`, "");
  if (rank !== undefined) lines.push(`**Retrieval rank:** ${rank || "not found"}`, "");
}

writeFileSync("report.md", lines.join("\n"));
console.log("Wrote report.md");
