// Day 1 - Experiment: how does temperature change the output?
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();
const MODEL = "claude-haiku-5-5";
const PROMPTS = [
  "Give me a name for a coffee shop. Reply with only the name.", // creative task
  "What is 17 * 23? Reply with only the number.",                // factual task
];
const TEMPERATURES = [0, 0.7, 1.0];
const RUNS = 3; // repeat to see variation

async function ask(prompt: string, temperature: number) {
  const r = await client.messages.create({
    model: MODEL,
    max_tokens: 50,
    temperature,
    messages: [{ role: "user", content: prompt }],
  });
  const block = r.content[0];
  return {
    text: block.type === "text" ? block.text.trim() : "",
    tokens: r.usage.input_tokens + r.usage.output_tokens,
  };
}

for (const prompt of PROMPTS) {
  console.log(`\n=== ${prompt}`);
  for (const t of TEMPERATURES) {
    const outputs: string[] = [];
    for (let i = 0; i < RUNS; i++) outputs.push((await ask(prompt, t)).text);
    const unique = new Set(outputs).size;
    console.log(`temp ${t.toFixed(1)} -> ${JSON.stringify(outputs)}  (unique: ${unique}/${RUNS})`);
  }
}

// OBSERVE: temp 0 -> (almost) identical answers; higher temp -> more variety.
// For the math question variety should NOT help. Which tasks want low temp?
