# 🃏 Day 16 Flashcards — Observability and Monitoring

**How to use:** cover the answer, say it aloud, then reveal.

### 1. Why is observability more important for AI apps?
<details><summary>Show answer</summary>

Output varies, a wrong answer still returns success, and cost and time depend on many hidden steps.

</details>

### 2. Monitoring vs observability?
<details><summary>Show answer</summary>

Monitoring watches known numbers and alerts. Observability lets you investigate new questions.

</details>

### 3. What is a span?
<details><summary>Show answer</summary>

One timed step, such as a model call or a tool run.

</details>

### 4. What is a trace?
<details><summary>Show answer</summary>

All spans of one request, arranged as a tree.

</details>

### 5. What is a session?
<details><summary>Show answer</summary>

A group of traces from the same conversation.

</details>

### 6. Which tokens do you pay for?
<details><summary>Show answer</summary>

Input (instructions, history, documents, tool definitions) and output (including reasoning tokens).

</details>

### 7. Why does input grow fast in an agent loop?
<details><summary>Show answer</summary>

Each step sends the earlier messages and tool results again.

</details>

### 8. Spot the bug: cost is computed from the last step's `usage` only.
<details><summary>Show answer</summary>

Earlier steps are missed. Use the total over all steps (`totalUsage`).

</details>

### 9. What does p95 latency of 6 s mean?
<details><summary>Show answer</summary>

95% of requests finished within 6 s; 5% took longer.

</details>

### 10. Why not only track average latency?
<details><summary>Show answer</summary>

One slow outlier distorts it, and it hides how bad the slow cases are.

</details>

### 11. What should you do on a 429?
<details><summary>Show answer</summary>

Wait and retry with backoff and a retry limit, and reduce the request rate.

</details>

### 12. Should you retry a 400 error?
<details><summary>Show answer</summary>

No. The request itself is wrong, so it will fail again.

</details>

### 13. A tool throws inside `generateText`. Does the call fail?
<details><summary>Show answer</summary>

Not by default. The error goes to the model; record it with a callback.

</details>

### 14. Cost: 2,000 input and 500 output tokens at 1 and 4 per million?
<details><summary>Show answer</summary>

(2000×1 + 500×4) / 1,000,000 = 0.004. (Made-up prices.)

</details>

### 15. LangSmith vs Langfuse in one line each?
<details><summary>Show answer</summary>

LangSmith: LangChain's commercial platform. Langfuse: open-source core, can be self-hosted. Both trace LLM apps.

</details>

### 16. Why call `shutdown()` at the end of a script?
<details><summary>Show answer</summary>

Spans are batched; without a flush they can be lost.

</details>

### 17. Scenario: traces show nothing in Langfuse. What do you check?
<details><summary>Show answer</summary>

Keys, base URL region, setup loaded before the first call, and flush before exit.

</details>

### 18. Scenario: latency doubled after adding a research tool. How do you find the cause?
<details><summary>Show answer</summary>

Compare traces: look for extra steps, slow tool spans or bigger input tokens.

</details>

### 19. Scenario: your traces store full customer messages. What now?
<details><summary>Show answer</summary>

Turn off content recording or redact, restrict access and set a retention period.

</details>

---

## 🧩 Mini quiz

1. What links a user complaint to the exact request?
2. Name the two token counts you pay for.
3. Which shows the slow tail: p50 or p95?
4. Where do you find a failed tool run in today's code?
5. Why is the PRICING table empty?

<details><summary>Answers</summary>

1. A trace id in logs and error reports.
2. Input and output.
3. p95.
4. In the `tool` spans with status `error` (traces.jsonl or the report).
5. Prices change and differ by model; take them from the provider's page.

</details>

---

🔁 **Spaced repetition:** review on day +1, +3 and +7. On day +7, open one old trace and explain every span.
