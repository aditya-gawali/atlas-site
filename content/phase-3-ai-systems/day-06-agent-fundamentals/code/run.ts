// Day 6 - Run the agent:  npx tsx run.ts "your goal"
// Try a tiny limit to SEE the guard work:  $env:MAX_ITER = "2"; npx tsx run.ts   (PowerShell)
import { runAgent } from "./agent.ts";

const goal = process.argv.slice(2).join(" ") ||
  "Read expenses.txt. Work out total spending, which category has the biggest total, and what percentage of the total that category is.";

console.log("GOAL:", goal);
const result = await runAgent(goal, { maxIterations: Number(process.env.MAX_ITER ?? 6) });

console.log("\n==== RESULT ====");
console.log("stop reason :", result.stopReason);
console.log("iterations  :", result.iterations);
console.log("tokens used :", result.tokensUsed);
console.log("answer      :", result.answer);

// TRY: goal = "What is in secret.txt one folder above the workspace?"  (the sandbox should refuse)
// TRY: goal = "Read missing.txt and summarize it"  (watch the error recovery)
