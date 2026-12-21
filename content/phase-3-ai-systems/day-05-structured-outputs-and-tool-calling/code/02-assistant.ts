// Day 5 - The tool-calling loop: ask -> (tool_use -> run -> tool_result)* -> final answer.
import Anthropic from "@anthropic-ai/sdk";
import { executeTool, toolDefs } from "./tools.ts";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY
const MODEL = "claude-sonnet-5-5";
const MAX_TURNS = 5; // safety cap so a confused model cannot loop forever

const question = process.argv.slice(2).join(" ") ||
  "What's the weather in Pune? Also, what is the total of all of Priya's orders plus 18% GST?";
console.log("USER:", question, "\n");

const messages: Anthropic.MessageParam[] = [{ role: "user", content: question }];

for (let turn = 1; turn <= MAX_TURNS; turn++) {
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: "You are a helpful assistant. Use tools for weather, maths and order data. Never guess numbers.",
    tools: toolDefs,
    messages,
  });
  console.log(`[turn ${turn}] stop_reason=${res.stop_reason} in=${res.usage.input_tokens} out=${res.usage.output_tokens}`);

  messages.push({ role: "assistant", content: res.content }); // keep the model's tool_use blocks in history

  if (res.stop_reason !== "tool_use") {
    for (const block of res.content) if (block.type === "text") console.log("\nASSISTANT:", block.text);
    break;
  }

  // The model may request several tools at once; answer each with a matching tool_use_id.
  const results: Anthropic.ToolResultBlockParam[] = [];
  for (const block of res.content) {
    if (block.type !== "tool_use") continue;
    const out = await executeTool(block.name, block.input);
    console.log(`  -> ${block.name}(${JSON.stringify(block.input)}) ${out.is_error ? "ERROR" : "ok"}: ${out.content}`);
    results.push({ type: "tool_result", tool_use_id: block.id, content: out.content, is_error: out.is_error });
  }
  messages.push({ role: "user", content: results }); // tool results go back as a USER message

  if (turn === MAX_TURNS) console.log("\nStopped: reached MAX_TURNS without a final answer.");
}

// TRY: ask "What is 10 / 0?" and watch the error flow back to the model.
// TRY: ask for the weather in "Atlantis" and see how it explains the failure.
