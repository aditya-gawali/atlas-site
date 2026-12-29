// Day 17 - Run every case through each candidate model, then judge the answers.
// Usage: npm run eval            (all cases)
//        npm run eval -- 5       (first 5 cases: cheap smoke test)
import { createGoogle } from "@ai-sdk/google";
import { generateText, isStepCount } from "ai";
import { mkdirSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { loadApp, type Source } from "./app";
import { CANDIDATES, DELAY_MS, JUDGE_MODEL, loadDataset, normalise, RESULTS_DIR } from "./config";
import { judge } from "./judge";
import { evalRetrieval } from "./retrieval";

const app = await loadApp();
const google = createGoogle({ apiKey: process.env.GEMINI_API_KEY });
const limit = Number(process.argv[2]) || Infinity;
const cases = loadDataset().slice(0, limit);
const retrieval = await evalRetrieval(app.search);
const rows = [];

for (const modelId of CANDIDATES) {
  for (const c of cases) {
    const base = { model: modelId, id: c.id, category: c.category, question: c.question, answerable: c.answerable };
    try {
      const started = performance.now();
      const result = await generateText({
        model: google(modelId),
        instructions: app.instructions,
        prompt: c.question,
        tools: app.tools,
        stopWhen: isStepCount(5),
        maxRetries: 5,
      });
      const latencyMs = Math.round(performance.now() - started);
      const sources = result.steps
        .flatMap((s) => s.toolResults)
        .flatMap((r) => (r.output as { sources: Source[] }).sources);
      const context = [...new Map(sources.map((s) => [s.ref, `[${s.ref}] ${s.text}`])).values()].join("\n");
      const verdict = await judge(c, result.text, context);
      const hasFacts = c.mustInclude.every((m) => normalise(result.text).includes(normalise(m)));
      const { inputTokens = 0, outputTokens = 0 } = result.usage; // all steps (AI SDK 7)
      rows.push({ ...base, answer: result.text, latencyMs, inputTokens, outputTokens, hasFacts, verdict });
      console.log(modelId, c.id, verdict.correctness);
    } catch (e) {
      // A crash is a failed case, not a reason to lose the whole run.
      rows.push({ ...base, error: (e as Error).message });
      console.error(modelId, c.id, "ERROR", (e as Error).message);
    }
    await sleep(DELAY_MS); // stay under free-tier rate limits
  }
}

mkdirSync(RESULTS_DIR, { recursive: true });
const run = { date: new Date().toISOString(), judge: JUDGE_MODEL, cases: cases.length, retrieval, rows };
writeFileSync(`${RESULTS_DIR}/latest.json`, JSON.stringify(run, null, 2));
writeFileSync(`${RESULTS_DIR}/run-${Date.now()}.json`, JSON.stringify(run, null, 2));
console.log("Saved results/latest.json. Next: npm run report");
