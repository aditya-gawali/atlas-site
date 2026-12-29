// Day 17 - Regression gate: fail (exit 1) if the latest run is worse than the baseline.
// Save a baseline once: copy results/latest.json to baseline.json (and commit it).
import { existsSync } from "node:fs";
import { RESULTS_DIR } from "./config";
import { passed, readRun, summarise } from "./metrics";

if (!existsSync("baseline.json")) {
  console.error("No baseline.json. Copy results/latest.json to baseline.json first.");
  process.exit(1);
}
const before = readRun("baseline.json");
const after = readRun(`${RESULTS_DIR}/latest.json`);
const TOLERANCE = 0.03; // about one case in 37: model output varies a little between runs
let failed = false;

for (const model of new Set(after.rows.map((r) => r.model))) {
  const old = before.rows.filter((r) => r.model === model);
  if (!old.length) {
    console.log(`${model}: not in baseline, skipped`);
    continue;
  }
  const now = after.rows.filter((r) => r.model === model);
  const [a, b] = [summarise(old), summarise(now)];
  console.log(`${model}: pass ${(a.pass * 100).toFixed(0)}% -> ${(b.pass * 100).toFixed(0)}%`);
  const broken = now.filter((r) => !passed(r) && old.some((o) => o.id === r.id && passed(o)));
  if (broken.length) console.log("  newly failing:", broken.map((r) => r.id).join(", "));
  if (b.pass < a.pass - TOLERANCE) failed = true;
}

if (after.retrieval.mrr < before.retrieval.mrr - TOLERANCE) {
  console.log(`Retrieval MRR dropped: ${before.retrieval.mrr.toFixed(2)} -> ${after.retrieval.mrr.toFixed(2)}`);
  failed = true;
}
console.log(failed ? "REGRESSION" : "OK");
process.exit(failed ? 1 : 0);
