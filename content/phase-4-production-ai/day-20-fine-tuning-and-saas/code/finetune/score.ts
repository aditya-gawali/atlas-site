// Compare every predictions file on the SAME held-out examples.
import { existsSync } from "node:fs";
import { dataPath, parseLabel, readJsonl, type Example } from "./data.js";

const expected = readJsonl<Example>(dataPath("eval.jsonl")).map((e) => parseLabel(e.messages[2].content)!);
const table: Record<string, Record<string, string>> = {};

for (const name of ["gemini", "base", "lora"]) {
  const path = new URL(`./predictions-${name}.jsonl`, import.meta.url);
  if (!existsSync(path)) continue;
  const outputs = readJsonl<{ output: string }>(path).map((p) => parseLabel(p.output));
  if (outputs.length !== expected.length) {
    console.error(`${name}: expected ${expected.length} predictions, got ${outputs.length}`);
    continue;
  }
  const percent = (test: (i: number) => boolean) => `${Math.round((expected.filter((_, i) => test(i)).length / expected.length) * 100)}%`;
  table[name] = {
    "valid JSON": percent((i) => outputs[i] !== null),
    category: percent((i) => outputs[i]?.category === expected[i].category),
    priority: percent((i) => outputs[i]?.priority === expected[i].priority),
    "both right": percent((i) => outputs[i]?.category === expected[i].category && outputs[i]?.priority === expected[i].priority),
  };
}

if (!Object.keys(table).length) console.log("No predictions yet. Run `npm run baseline` or lora/train_lora.py first.");
else {
  console.table(table);
  console.log(`Only ${expected.length} examples: one miss moves a score a lot. Collect more before deciding.`);
}
