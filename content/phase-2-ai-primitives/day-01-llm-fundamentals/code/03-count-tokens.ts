// Day 1 - Count tokens before sending. Useful for budgeting (Day 3) and cost (Project 1).
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({});
const MODEL = "gemini-3.5-flash-lite";

const samples: Record<string, string> = {
  "short english": "Hello world",
  "long english": "The quick brown fox jumps over the lazy dog. ".repeat(20),
  "code": "function add(a: number, b: number) { return a + b; }",
  "numbers": "3.14159265358979323846264338327950288",
  "hindi": "नमस्ते, आप कैसे हैं? मैं ठीक हूँ।",
  "emoji": "🚀🔥😀🎉",
};

console.log("label".padEnd(15), "chars".padEnd(7), "tokens".padEnd(8), "chars/token");
for (const [label, text] of Object.entries(samples)) {
  const { totalTokens } = await ai.models.countTokens({ model: MODEL, contents: text });
  if (!totalTokens) throw new Error(`No token count returned for "${label}".`);
  console.log(
    label.padEnd(15),
    String(text.length).padEnd(7),
    String(totalTokens).padEnd(8),
    (text.length / totalTokens).toFixed(2),
  );
}
// OBSERVE: English ~4 chars/token; code, numbers, non-English and emoji are "token hungry".
