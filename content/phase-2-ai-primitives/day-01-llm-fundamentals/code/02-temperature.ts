// Day 1 - Experiment: how does temperature change the output?
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({});
const MODEL = "gemini-3.5-flash-lite";
const PROMPTS = [
  "Give me a name for a coffee shop. Reply with only the name.", // creative task
  "What is 17 * 23? Reply with only the number.",                // factual task
];
const TEMPERATURES = [0, 0.7, 1.0];
const RUNS = 3; // repeat to see variation

async function ask(prompt: string, temperature: number) {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { maxOutputTokens: 500, temperature },
  });
  return response.text?.trim() ?? `(no text: ${response.candidates?.[0]?.finishReason})`;
}

for (const prompt of PROMPTS) {
  console.log(`\n=== ${prompt}`);
  for (const t of TEMPERATURES) {
    const outputs: string[] = [];
    for (let i = 0; i < RUNS; i++) outputs.push(await ask(prompt, t));
    const unique = new Set(outputs).size;
    console.log(`temp ${t.toFixed(1)} -> ${JSON.stringify(outputs)}  (unique: ${unique}/${RUNS})`);
  }
}

// OBSERVE: temp 0 -> (almost) identical answers; higher temp -> more variety.
// For the math question variety should NOT help. Which tasks want low temp?
