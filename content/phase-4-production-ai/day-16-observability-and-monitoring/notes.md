# Day 16 — Observability and Monitoring

🎯 **Goal:** See what your AI app actually did: every model call and tool run, with its tokens, time, cost and errors.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file; look at the three figures |
| 💻 Code | 2 h | Run the demo, read the report, connect Langfuse |
| 📝 Project + revision | 1 h | Trace your [Project 2 app](../../Phase-3-AI-Systems/Day-14-Knowledge-Research-Agent/notes.md); flashcards |

---

## 🧠 The big picture in 30 seconds

An AI request is often a chain: model, tool, model, tool, model. When the answer is wrong, slow or expensive, a single log line cannot tell you which step did it. **Observability** records each step so you can look inside after the fact.

> 💡 **Analogy:** a parcel tracking page. You see every stop and how long it sat there, not only "delivered" or "lost".

---

## 1. Why AI observability matters

| Normal web app | AI app |
|----------------|--------|
| Same input, same output | Output varies |
| Errors throw | A wrong answer returns "200 OK" |
| Cost per request is small and steady | Cost depends on tokens and loop length |
| One or two steps | Many model and tool steps |

**Monitoring** watches known numbers and alerts you (error rate, p95 latency). **Observability** lets you investigate questions you did not plan for ("why did this answer cite the wrong file?").

**Why it matters:** you cannot fix what you cannot see.

---

## 2. LLM tracing

**Tracing** records one request from start to finish, including what each step received and returned (if you choose to store content).

```text
chat request
  LLM call  → asks for searchDocuments
  tool      → 5 passages
  LLM call  → final answer
```

**OpenTelemetry** is the open standard many tools use to carry this data.

**Why it matters:** a trace turns "the bot was weird" into something you can read.

---

## 3. Traces, spans and execution logs

| Term | Meaning | Example |
|------|---------|---------|
| **Span** | One timed step | A tool run, 120 ms |
| **Trace** | All spans of one request, as a tree | A whole chat turn |
| **Session** | Traces of one conversation | Ten chat turns |
| **Log** | One event line | `tool failed: timeout` |

![A trace drawn as a timeline of spans](images/01-trace-tree.svg)

*Figure 1 — Spans show where time and tokens went.*

Give every trace an **id** and put it in your logs and error reports, so a user complaint leads straight to the trace.

**Why it matters:** logs tell you *what* happened; a trace shows *how the steps connect*.

---

## 4. Monitoring token consumption

A **token** is a small piece of text. You pay for **input** tokens (instructions, history, documents, tool definitions) and **output** tokens (the answer, including reasoning tokens on thinking models).

```ts
const { totalUsage } = await generateText({ model, prompt });
console.log(totalUsage.inputTokens, totalUsage.outputTokens);
```

In an agent loop every step sends the earlier messages again, so input grows quickly. Count the **total** over all steps, not only the last one.

**Why it matters:** token growth is the usual cause of surprise bills and slow replies.

---

## 5. Monitoring latency

**Latency** is how long something takes. For streaming, also watch **time to first token**.

![Percentiles compared with the average](images/03-latency-percentiles.svg)

*Figure 2 — One slow request barely moves the typical time but defines the slow tail.*

- **p50:** half of requests are faster than this.
- **p95:** 95% are faster; the unlucky 5% are slower.

With only a few requests, p95 is just your slowest one.

**Why it matters:** users remember the slow requests.

---

## 6. Tracking API failures

| Failure | Typical sign | What to do |
|---------|--------------|------------|
| Bad request or model name | 400 / 404 | Fix the code; retrying will not help |
| Bad key | 401 / 403 | Fix the key; alert |
| Rate limit | 429 | Back off and retry |
| Server error or overload | 5xx | Retry with limits, maybe a fallback model |
| Timeout | Abort error | Set a time limit |

The AI SDK retries some failures for you (`maxRetries`, default 2).

⚠️ A tool that throws does **not** make `generateText` throw. The error goes back to the model, which carries on. Record tool errors separately or you will never see them.

**Why it matters:** hidden failures look like bad answers.

---

## 7. Model usage and cost monitoring

```text
cost = input tokens × input price + output tokens × output price
```

Prices are usually quoted per million tokens and differ by model. [`code/pricing.ts`](code/pricing.ts) has an empty `PRICING` table: fill it from your provider's pricing page.

Track cost **per feature, per user and per model**, and set budget alerts. It is the base for usage limits on [Day 20](../Day-20-Fine-Tuning-and-SaaS/notes.md).

**Why it matters:** one looping agent or heavy user can spend the month's budget.

---

## 8. LangSmith

**LangSmith** is LangChain's platform for tracing and evaluating LLM apps. It works with or without LangChain.

```ts
import { traceable } from "langsmith/traceable";
const search = traceable(async (q: string) => findDocs(q), { name: "search", run_type: "tool" });
```

Enable it with `LANGSMITH_TRACING=true` and `LANGSMITH_API_KEY`. It is a natural choice if you use LangChain or LangGraph ([Day 12](../../Phase-3-AI-Systems/Day-12-LangGraph/notes.md)).

**Why it matters:** you will meet it in many teams.

---

## 9. Langfuse

**Langfuse** is an open-source platform for traces, cost tracking, prompts and evaluations. Use its cloud or host it yourself. It plugs into the AI SDK:

```ts
registerTelemetry(new LangfuseVercelAiSdkIntegration());
```

| | LangSmith | Langfuse |
|---|-----------|----------|
| Source | Commercial product | Open-source core |
| Fits best with | LangChain / LangGraph | Any stack, OpenTelemetry |
| Self-hosting | Check current plans | Yes |

![Telemetry going to a local file and to Langfuse](images/02-telemetry-flow.svg)

*Figure 3 — Today's code works with or without an account.*

⚠️ Traces can contain personal data. The demo records no prompts or answers unless you turn it on. See [Day 15](../Day-15-AI-Security-and-Guardrails/notes.md).

**Why it matters:** this is the tool you integrate today.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| Trace / span | Whole request / one step |
| Session | Group of traces from one conversation |
| `totalUsage` | Tokens over all steps |
| TTFT | Time to first token |
| p50 / p95 | Typical / slow-tail latency |
| 429 | Rate limited |
| Flush / shutdown | Send buffered spans before exit |

---

## ⚠️ Common mistakes & gotchas

1. A script exits before spans are sent: call `shutdown()`.
2. Telemetry registered twice, or after the first model call.
3. Counting only the last step's tokens.
4. Watching only the average latency.
5. Ignoring tool errors because the request "succeeded".
6. Recording prompts that contain secrets or personal data.
7. Wrong region in `LANGFUSE_BASE_URL`, so nothing shows up.

---

## 💻 Hands-on task

**Steps**
1. Set up from [`code/README.md`](code/README.md).
2. `npm start`: a success, a failing tool and a failing API call.
3. `npm run report`: find the slowest span and both failures.
4. Fill in [`code/pricing.ts`](code/pricing.ts) and run the report again.
5. Add Langfuse keys, run again, and open each trace in the UI.
6. Add tracing to your Project 2 app using the code README.

**Expected shape**

```text
[policy-question] The hotel limit is 120 EUR per night.
[tool-failure] I could not get the exchange rate ...
[api-failure] FAILED: ...
```

The wording varies. In the report you should see an error on `tool:getExchangeRate` (if the model called it) and on `llm:model-that-does-not-exist`.

**Stretch goals**
- ⭐ Record time to first token with `streamText`.
- ⭐ Print a warning when a request uses more than a token budget.
- ⭐ Add a thumbs up/down score to traces.

---

## 🔗 Project connection

Project 3 requires LLM observability and performance monitoring. Add it to Project 2 now, so tomorrow's [evals](../Day-17-Evals/notes.md) can use real traces as test questions.

---

## ✅ Revision checklist

- [ ] I can explain trace vs span vs log.
- [ ] I know why input tokens grow in an agent loop.
- [ ] I know what p95 tells me.
- [ ] I know why tool errors need separate tracking.
- [ ] I can estimate cost from token counts and prices.

**🗣️ Explain it to a friend:** *"The bot was slow and expensive yesterday. How do you find out why?"*

---

## 📚 Further reading

- Langfuse documentation: TypeScript SDK, Vercel AI SDK integration, Masking.
- LangSmith documentation: Observability quickstart.
- AI SDK documentation: Telemetry, Lifecycle callbacks.
- OpenTelemetry documentation: Traces.
