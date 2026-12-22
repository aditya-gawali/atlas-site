// Day 5 - The tool-calling loop: ask -> (functionCall -> run -> functionResponse)* -> final answer.
import type { Content, Part } from "@google/genai";
import { createGoogleClient, MODEL } from "./gemini.ts";
import { executeTool, toolDefs } from "./tools.ts";

const ai = createGoogleClient();
const MAX_TURNS = 5; // safety cap so a confused model cannot loop forever

const question = process.argv.slice(2).join(" ") ||
  "What's the weather in Pune? Also, what is the total of all of Priya's orders plus 18% GST?";
console.log("USER:", question, "\n");

const contents: Content[] = [{ role: "user", parts: [{ text: question }] }];

for (let turn = 1; turn <= MAX_TURNS; turn++) {
  const res = await ai.models.generateContent({
    model: MODEL,
    contents,
    config: {
      systemInstruction: "You are a helpful assistant. Use tools for weather, maths and order data. Never guess numbers.",
      tools: [{ functionDeclarations: toolDefs }],
      maxOutputTokens: 2048,
    },
  });
  const u = res.usageMetadata;
  console.log(`[turn ${turn}] finish=${res.candidates?.[0]?.finishReason} in=${u?.promptTokenCount} out=${u?.candidatesTokenCount}`);

  const content = res.candidates?.[0]?.content;
  if (!content?.parts?.length) throw new Error("The model returned no content.");
  contents.push(content); // push it unchanged: it can carry thought signatures the API needs back

  const calls = res.functionCalls ?? [];
  if (calls.length === 0) {
    console.log("\nASSISTANT:", res.text);
    break;
  }

  // The model may request several tools at once; answer every one.
  const results: Part[] = [];
  for (const call of calls) {
    const out = await executeTool(call.name ?? "", call.args);
    console.log(`  -> ${call.name}(${JSON.stringify(call.args)}) ${out.is_error ? "ERROR" : "ok"}: ${out.content}`);
    results.push({
      functionResponse: { id: call.id, name: call.name, response: out.is_error ? { error: out.content } : { output: out.content } },
    });
  }
  contents.push({ role: "user", parts: results }); // tool results go back as a USER turn

  if (turn === MAX_TURNS) console.log("\nStopped: reached MAX_TURNS without a final answer.");
}

// TRY: ask "What is 10 / 0?" and watch the error flow back to the model.
// TRY: ask for the weather in "Atlantis" and see how it explains the failure.
