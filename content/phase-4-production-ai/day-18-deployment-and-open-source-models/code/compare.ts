// Day 18 - Same questions, same documents: local model vs hosted model.
import { generateText } from "ai";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { HOSTED_MODEL, hostedModel, localModel, localReasoning, OLLAMA_MODEL } from "./llm";

const folder = resolve(import.meta.dirname, "../../../Phase-3-AI-Systems/Day-08-RAG-Fundamentals/code/docs");
const context = readdirSync(folder)
  .map((f) => `[${f}]\n${readFileSync(join(folder, f), "utf8")}`)
  .join("\n");

const questions = [
  "How many days of annual leave do I get?",
  "What is the hotel limit in a metro city?",
  "I was sick for two days. Do I need a certificate?",
  "I want to work from another country for three weeks. What do I need?",
  "What is the notice period if I resign?", // not in the documents
];

const models = [
  { name: `local ${OLLAMA_MODEL}`, model: localModel, reasoning: localReasoning },
  { name: `hosted ${HOSTED_MODEL}`, model: hostedModel(), reasoning: undefined },
];
const out = ["# Local vs hosted", ""];

for (const question of questions) {
  out.push(`## ${question}`, "");
  for (const { name, model, reasoning } of models) {
    const started = performance.now();
    try {
      const { text, usage } = await generateText({
        model,
        reasoning,
        instructions: "Answer only from the documents. If they do not say, say so. Be brief.",
        prompt: `<documents>\n${context}\n</documents>\n\nQuestion: ${question}`,
      });
      const seconds = ((performance.now() - started) / 1000).toFixed(1);
      out.push(`**${name}** (${seconds} s, ${usage.inputTokens} in / ${usage.outputTokens} out)`, "", text, "");
    } catch (e) {
      out.push(`**${name}** failed: ${(e as Error).message}`, "");
    }
    console.log(name, "-", question);
  }
}

writeFileSync("comparison.md", out.join("\n"));
console.log("Wrote comparison.md. Read it and mark each answer right or wrong.");
