// Day 3 - Demo: tiny budget so you can SEE summarization and trimming happen.
import "dotenv/config";
import { HistoryManager } from "./history-manager.ts";

const chat = new HistoryManager({
  system: "You are a friendly travel-planning assistant. Keep answers under 60 words.",
  model: "gemini-2.5-flash-lite",
  maxInputTokens: 450, // deliberately small - raise it later and compare
  maxOutputTokens: 150,
  keepRecent: 4,
});

const turns = [
  "Hi! I'm Priya. I'm planning a 5-day trip to Japan in April with a budget of 2000 USD.",
  "I love street food and hate crowded places. Any city suggestions?",
  "Tell me more about Kyoto - what should I see?",
  "How many days should I spend in Tokyo versus Kyoto?",
  "Suggest a rough daily budget breakdown.",
  "What was my total budget and what do I dislike? (tests memory)",
];

for (const t of turns) {
  console.log(`\nUSER: ${t}`);
  const { text, usage, estimatedPromptTokens } = await chat.chat(t);
  console.log(`BOT : ${text}`);
  console.log(`  [est. prompt tokens: ${estimatedPromptTokens} | real in/out: ${usage?.promptTokenCount ?? "n/a"}/${usage?.candidatesTokenCount ?? "n/a"}]`);
}

console.log("\n=== FINAL SUMMARY HELD BY THE MANAGER ===\n" + chat.getSummary());
// CHECK: did the last answer still remember "2000 USD" and "hate crowded places" after summarization?
