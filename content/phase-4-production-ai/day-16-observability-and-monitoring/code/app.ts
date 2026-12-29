// Day 16 - Three requests: a good one, a failing tool and a failing API call.
import { langfuseEnabled, recordContent, shutdown } from "./instrumentation"; // keep first
import { createGoogle } from "@ai-sdk/google";
import { propagateAttributes, startActiveObservation } from "@langfuse/tracing";
import { generateText, isStepCount, tool } from "ai";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createTracer, describe } from "./tracer";

const google = createGoogle({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
const sessionId = randomUUID();

const tools = {
  getPolicy: tool({
    description: "Get a company policy by topic.",
    inputSchema: z.object({ topic: z.string() }),
    execute: async () => "Hotel limit is 120 EUR per night.",
  }),
  getExchangeRate: tool({
    description: "Get the exchange rate between two currencies.",
    inputSchema: z.object({ from: z.string(), to: z.string() }),
    execute: async (): Promise<string> => { throw new Error("Rate service unavailable"); },
  }),
};

async function ask(name: string, prompt: string, modelId = MODEL) {
  const tracer = createTracer(name, modelId);
  // These two calls group everything into one named Langfuse trace (no-ops without Langfuse).
  await propagateAttributes({ sessionId, traceName: name, tags: ["day-16"] }, () =>
    startActiveObservation(name, async () => {
      try {
        const { text, totalUsage } = await generateText({
          model: google(modelId),
          prompt,
          tools,
          stopWhen: isStepCount(5),
          maxRetries: 2,
          abortSignal: AbortSignal.timeout(30_000),
          telemetry: { functionId: name, recordInputs: recordContent, recordOutputs: recordContent },
          ...tracer.callbacks,
        });
        tracer.finish();
        console.log(`\n[${name}] ${text}\n  tokens: ${totalUsage.totalTokens}  trace: ${tracer.traceId}`);
      } catch (error) {
        tracer.finish(error);
        console.log(`\n[${name}] FAILED: ${describe(error)}\n  trace: ${tracer.traceId}`);
      }
    }),
  );
}

console.log(`Langfuse: ${langfuseEnabled ? "on" : "off (local traces.jsonl only)"}`);
try {
  await ask("policy-question", "What is the hotel limit? Use the policy tool.");
  await ask("tool-failure", "Convert 120 EUR to INR using the exchange rate tool.");
  await ask("api-failure", "Say hello.", "model-that-does-not-exist");
} finally {
  await shutdown();
}
