# 🃏 Day 13 Flashcards — Vercel AI SDK

**How to use:** cover the answer, say it aloud, then reveal.

### 1. What are the three layers of the AI SDK?
<details><summary>Show answer</summary>

Core, providers and UI hooks.

</details>

### 2. `generateText` vs `streamText`?
<details><summary>Show answer</summary>

One returns the finished result; the other delivers it in pieces.

</details>

### 3. Does streaming make generation faster?
<details><summary>Show answer</summary>

Not much overall. The user sees the first words sooner.

</details>

### 4. What is in a `UIMessage`?
<details><summary>Show answer</summary>

An id, a role and an array of parts.

</details>

### 5. What converts UI messages for the model?
<details><summary>Show answer</summary>

`await convertToModelMessages(messages)`.

</details>

### 6. What is the part type for a tool called `searchDocs`?
<details><summary>Show answer</summary>

`tool-searchDocs`.

</details>

### 7. Name two tool part states.
<details><summary>Show answer</summary>

`input-available` and `output-available` (others include `output-error`, `approval-requested`).

</details>

### 8. What does `stopWhen: isStepCount(5)` do?
<details><summary>Show answer</summary>

Limits the model/tool loop to 5 steps.

</details>

### 9. How do you get a typed object?
<details><summary>Show answer</summary>

`generateText` with `output: Output.object({ schema })`, then read `output`.

</details>

### 10. What does `useChat` manage?
<details><summary>Show answer</summary>

Messages, sending, stream updates, status and stopping.

</details>

### 11. Spot the bug: `NEXT_PUBLIC_GEMINI_API_KEY`.
<details><summary>Show answer</summary>

That prefix ships the value to the browser. Keep keys server-side without it.

</details>

### 12. Spot the bug: the chat shows a tool running but never an answer.
<details><summary>Show answer</summary>

The loop stopped after the tool call. Raise the step limit.

</details>

### 13. Where must permissions be checked?
<details><summary>Show answer</summary>

On the server, in the route or tool.

</details>

### 14. Why not trust the history the client sends?
<details><summary>Show answer</summary>

It can be edited. Keep authoritative data on the server.

</details>

### 15. Scenario: you want to move from Gemini to another provider. What changes?
<details><summary>Show answer</summary>

The provider setup in one file, then re-test.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: `useChat` runs on the server.
2. Which function streams text?
3. Which option replaced `system` for the system prompt in version 7?
4. Where do tools execute in this app?
5. What should a user be able to do during a long stream?

<details><summary>Answers</summary>

1. False.
2. `streamText`.
3. `instructions`.
4. On the server.
5. Stop it.

</details>

🔁 **Spaced repetition:** review again on **Day 14**, **Day 16** and **Day 20**.
