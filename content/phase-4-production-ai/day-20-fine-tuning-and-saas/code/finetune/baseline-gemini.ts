// Prompting baseline: how good is a hosted model with NO training? Beat this before fine-tuning.
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { GoogleGenAI } from "@google/genai";
import { dataPath, readJsonl, type Example } from "./data.js";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = "gemini-3.5-flash-lite";
const lines: string[] = [];

for (const { messages } of readJsonl<Example>(dataPath("eval.jsonl"))) {
  const [system, user] = messages;
  const response = await ai.models.generateContent({
    model,
    contents: user.content,
    config: { systemInstruction: system.content, responseMimeType: "application/json", temperature: 0 },
  });
  lines.push(JSON.stringify({ output: response.text ?? "" }));
  console.log(user.content, "->", response.text);
}

writeFileSync(new URL("./predictions-gemini.jsonl", import.meta.url), lines.join("\n") + "\n");
console.log("Saved predictions-gemini.jsonl. Now run: npm run score");
