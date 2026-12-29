// Regression check: npm run eval. Uses a throwaway database and the Day 8 sample documents.
import "dotenv/config";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DB_PATH = join(mkdtempSync(join(tmpdir(), "eval-")), "eval.db");
const { register } = await import("../lib/auth");
const { ingest, search } = await import("../lib/rag");
const { model } = await import("../lib/ai");
const { INSTRUCTIONS } = await import("../lib/agent");
const { generateText } = await import("ai");

const docs = process.env.DOCS_DIR ?? "../../../Phase-3-AI-Systems/Day-08-RAG-Fundamentals/code/docs";
const who = { userId: register("eval@example.test", "eval-only-password", "Eval"), orgId: 1 };
for (const name of readdirSync(docs)) await ingest(who, new File([readFileSync(join(docs, name), "utf8")], name), "org");

const cases = readFileSync("evals/dataset.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
let retrieved = 0, answerable = 0, correct = 0;
for (const c of cases) {
  const sources = await search(who, c.question, 3);
  if (c.file) { answerable++; if (sources.some((s) => s.file === c.file)) retrieved++; }
  const { text } = await generateText({
    model,
    instructions: INSTRUCTIONS,
    prompt: `Sources:\n${sources.map((s) => `[${s.ref}] ${s.text}`).join("\n")}\n\nQuestion: ${c.question}`,
  });
  const ok = text.toLowerCase().replace(/’/g, "'").includes(c.expect.toLowerCase());
  if (ok) correct++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${c.question}`);
}
console.log(`\nHit@3: ${retrieved}/${answerable}   Answers: ${correct}/${cases.length}`);
if (correct / cases.length < 0.8) process.exitCode = 1; // fails CI below 80%
