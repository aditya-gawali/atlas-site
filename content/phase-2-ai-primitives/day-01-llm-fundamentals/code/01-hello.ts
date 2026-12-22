// Day 1 - First LLM call. Goal: understand what comes BACK, not just the text.
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({}); // reads GEMINI_API_KEY from the environment (.env)

const response = await ai.models.generateContent({
  model: "gemini-3.5-flash-lite", // small + cheap model is perfect for experiments
  contents: "Explain what a token is in 2 sentences.",
  config: { maxOutputTokens: 200 }, // hard cap on OUTPUT tokens
});

// 1) The answer (response.text joins the text parts)
console.log("ANSWER:\n", response.text);

// 2) Everything else worth inspecting
console.log("\n--- METADATA ---");
console.log("model         :", response.modelVersion);
console.log("finish_reason :", response.candidates?.[0]?.finishReason); // STOP | MAX_TOKENS | SAFETY
console.log("input tokens  :", response.usageMetadata?.promptTokenCount);
console.log("output tokens :", response.usageMetadata?.candidatesTokenCount);
console.log("thought tokens:", response.usageMetadata?.thoughtsTokenCount ?? 0); // reasoning is counted separately

// 3) Full raw response - read it once, top to bottom
console.log("\n--- RAW ---");
console.log(JSON.stringify(response, null, 2));

// TRY: set maxOutputTokens to 20 and watch finish_reason change to "MAX_TOKENS".
