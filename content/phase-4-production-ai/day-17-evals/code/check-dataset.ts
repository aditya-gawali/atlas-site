// Day 17 - Test the test data first. No API key needed.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DOCS_DIR, loadDataset, normalise } from "./config";

const docs = normalise(
  readdirSync(DOCS_DIR).map((f) => readFileSync(join(DOCS_DIR, f), "utf8")).join("\n"),
);
const cases = loadDataset();
const problems: string[] = [];
const ids = new Set<string>();

for (const c of cases) {
  if (ids.has(c.id)) problems.push(`${c.id}: duplicate id`);
  ids.add(c.id);
  if (c.answerable && !c.evidence.length) problems.push(`${c.id}: answerable but no evidence`);
  if (!c.answerable && c.evidence.length) problems.push(`${c.id}: unanswerable but has evidence`);
  for (const e of c.evidence) {
    if (!docs.includes(normalise(e))) problems.push(`${c.id}: evidence not found in documents: "${e}"`);
  }
}

const unanswerable = cases.filter((c) => !c.answerable).length;
console.log(`${cases.length} cases (${unanswerable} unanswerable)`);
if (cases.length < 30) problems.push("fewer than 30 cases");
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Dataset OK");
