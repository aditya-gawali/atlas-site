// Day 16 - A tiny local tracer: one JSON line per span, using AI SDK lifecycle callbacks.
// Only metadata is stored (names, times, tokens, errors): no prompts, no answers.
import { appendFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

export const TRACE_FILE = new URL("./traces.jsonl", import.meta.url);

export interface Span {
  time: string; traceId: string; kind: "trace" | "llm" | "tool"; name: string; ms: number;
  status: "ok" | "error"; inputTokens?: number; outputTokens?: number; error?: string;
}

// Short and scrubbed: error messages can contain request data.
export const describe = (e: unknown) => {
  const err = e as { name?: string; statusCode?: number; message?: string };
  const message = String(err?.message ?? e).replace(/AIza[\w-]+|[\w.+-]+@[\w.-]+/g, "[hidden]");
  return `${err?.name ?? "Error"} ${err?.statusCode ?? ""} ${message}`.slice(0, 200);
};

export function createTracer(name: string, modelId: string) {
  const traceId = randomUUID();
  const started = performance.now();
  let callStarted = started;
  let waitingForModel = false;

  const write = (span: Omit<Span, "time" | "traceId">) =>
    appendFileSync(TRACE_FILE, JSON.stringify({ time: new Date().toISOString(), traceId, ...span }) + "\n");

  return {
    traceId,
    // Spread these into generateText / streamText.
    callbacks: {
      onLanguageModelCallStart: () => { callStarted = performance.now(); waitingForModel = true; },
      onLanguageModelCallEnd: (e: { usage: { inputTokens?: number; outputTokens?: number } }) => {
        waitingForModel = false;
        write({ kind: "llm", name: modelId, ms: performance.now() - callStarted, status: "ok",
          inputTokens: e.usage.inputTokens ?? 0, outputTokens: e.usage.outputTokens ?? 0 });
      },
      // A tool that throws does NOT fail generateText, so record it here.
      onToolExecutionEnd: (e: { toolCall: { toolName: string }; toolExecutionMs: number; toolOutput: { type: string; error?: unknown } }) => {
        const failed = e.toolOutput.type === "tool-error";
        write({ kind: "tool", name: e.toolCall.toolName, ms: e.toolExecutionMs,
          status: failed ? "error" : "ok", ...(failed && { error: describe(e.toolOutput.error) }) });
      },
    },
    // Call once when the request finishes. Pass the error if it threw.
    finish(error?: unknown) {
      const failure = error === undefined ? {} : { error: describe(error) };
      if (error !== undefined && waitingForModel) {
        write({ kind: "llm", name: modelId, ms: performance.now() - callStarted, status: "error", ...failure });
      }
      write({ kind: "trace", name, ms: performance.now() - started, status: error === undefined ? "ok" : "error", ...failure });
    },
  };
}
