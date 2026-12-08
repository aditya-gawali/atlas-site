// Day 1 - Count tokens before sending. Useful for budgeting (Day 3) and cost (Project 1).
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();
const MODEL = "claude-haiku-5-5";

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
  const { input_tokens } = await client.messages.countTokens({
    model: MODEL,
    messages: [{ role: "user", content: text }],
  });
  // NOTE: the count includes a few tokens of message overhead.
  console.log(
    label.padEnd(15),
    String(text.length).padEnd(7),
    String(input_tokens).padEnd(8),
    (text.length / input_tokens).toFixed(2),
  );
}
// OBSERVE: English ~4 chars/token; code, numbers, non-English and emoji are "token hungry".
