// Day 18 - Stream one answer from the local model and measure its speed.
// Usage: npm run ask -- "Explain quantization to a beginner"
import { streamText } from "ai";
import { localModel, localReasoning, OLLAMA_MODEL } from "./llm";

const prompt = process.argv.slice(2).join(" ") || "In three sentences, what is model inference?";
const started = performance.now();
let firstToken = 0;

const result = streamText({
  model: localModel,
  prompt,
  reasoning: localReasoning,
  onError: ({ error }) => {
    console.error("\nCannot reach the model. Is Ollama running and the model pulled?", error);
    process.exit(1);
  },
});

for await (const chunk of result.textStream) {
  firstToken ||= performance.now();
  process.stdout.write(chunk);
}

const { outputTokens = 0 } = await result.usage;
const seconds = (performance.now() - firstToken) / 1000;
console.log(`\n\n${OLLAMA_MODEL}`);
console.log(`time to first token: ${((firstToken - started) / 1000).toFixed(1)} s (first run includes loading)`);
console.log(`output tokens: ${outputTokens}, about ${(outputTokens / seconds).toFixed(1)} tokens/s`);
console.log("Now run `ollama ps` to see whether it is on the GPU or CPU.");
