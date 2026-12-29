# Day 16 — Hands-on code (observability)

Needs Node 22.15 or later.

```bash
npm install
cp .env.example .env      # put your GEMINI_API_KEY in .env
npm start                 # three requests: success, tool failure, API failure
npm run report            # tokens, p50/p95 latency, cost and failures
```

Without Langfuse keys, everything is written to `traces.jsonl` (metadata only).

**With Langfuse:** create a project, add the public key, secret key and base URL (match your region) to `.env`, run `npm start` again and open the Traces view. Content is not recorded unless `RECORD_CONTENT=true`.

| File | Purpose |
|------|---------|
| `instrumentation.ts` | Langfuse and OpenTelemetry setup (optional) |
| `tracer.ts` | Local JSONL tracer |
| `app.ts` | Traced demo requests |
| `report.ts` | Summary of the local traces |
| `pricing.ts` | `PRICING` table for you to fill in |

## Add it to your Project 2 app

1. Install the four `@langfuse/*` and `@opentelemetry/*` packages from `package.json`.
2. Create `instrumentation.ts` in the project root (Next.js runs `register` once at server start):

```ts
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.LANGFUSE_SECRET_KEY) return;
  const { NodeSDK } = await import("@opentelemetry/sdk-node");
  const { LangfuseSpanProcessor } = await import("@langfuse/otel");
  const { LangfuseVercelAiSdkIntegration } = await import("@langfuse/vercel-ai-sdk");
  const { registerTelemetry } = await import("ai");
  new NodeSDK({ spanProcessors: [new LangfuseSpanProcessor()] }).start();
  registerTelemetry(new LangfuseVercelAiSdkIntegration());
}
```

3. In `app/api/chat/route.ts`, create a tracer per request and add it to `streamText`:

```ts
const tracer = createTracer("chat", process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite");
// inside streamText({ ... }):
telemetry: { functionId: "chat", recordInputs: false, recordOutputs: false },
...tracer.callbacks,
onError: ({ error }) => { tracer.finish(error); },
onEnd: () => { tracer.finish(); },
```

A stream the user stops calls neither `onEnd` nor `onError`; add `onAbort: () => tracer.finish("aborted")`.

4. Do the same with `functionId: "research"` for the `generateText` call in `lib/agent.ts`.

On serverless hosting, also flush the Langfuse processor after each response; see Langfuse's Next.js guidance.

## LangSmith instead

Set `LANGSMITH_TRACING=true` and `LANGSMITH_API_KEY`, then wrap your functions with `traceable` from `langsmith/traceable` (use `run_type: "tool"` for tools).
