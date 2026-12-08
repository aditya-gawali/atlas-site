// Day 1 - First LLM call. Goal: understand what comes BACK, not just the text.
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

const response = await client.messages.create({
  model: "claude-haiku-5-5", // small + cheap model is perfect for experiments
  max_tokens: 200,           // hard cap on OUTPUT tokens
  messages: [{ role: "user", content: "Explain what a token is in 2 sentences." }],
});

// 1) The answer (content is an array of blocks; text blocks have .text)
const first = response.content[0];
console.log("ANSWER:\n", first.type === "text" ? first.text : first);

// 2) Everything else worth inspecting
console.log("\n--- METADATA ---");
console.log("model       :", response.model);
console.log("stop_reason :", response.stop_reason); // end_turn | max_tokens | stop_sequence
console.log("input tokens:", response.usage.input_tokens);
console.log("output tokens:", response.usage.output_tokens);

// 3) Full raw response - read it once, top to bottom
console.log("\n--- RAW ---");
console.log(JSON.stringify(response, null, 2));

// TRY: set max_tokens to 20 and watch stop_reason change to "max_tokens".
