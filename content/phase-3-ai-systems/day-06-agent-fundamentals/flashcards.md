# 🃏 Day 6 Flashcards — Agent Fundamentals

**How to use:** cover the answer, say it aloud, then reveal. Redo missed cards on day +1, +3, +7.

### 1. What is an AI agent?
<details><summary>Show answer</summary>

A system where an LLM, inside a loop, decides what to do next to reach a goal, takes actions through tools, and uses the results to choose further steps.

</details>

### 2. What are the main ingredients of an agent?
<details><summary>Show answer</summary>

Goal, brain (LLM), tools, memory (the message history), and a loop with limits.

</details>

### 3. How does an agent differ from a single LLM call?
<details><summary>Show answer</summary>

An LLM call is one step in, one answer out. An agent runs many steps, uses tools to act, sees the results, and the model decides what happens next (within your limits).

</details>

### 4. Write the agent loop in one line.
<details><summary>Show answer</summary>

Perceive → reason → act → observe → repeat, until the model gives a final answer or a limit stops it.

</details>

### 5. What does "perception" mean for an LLM agent?
<details><summary>Show answer</summary>

What the model sees this turn: the goal, the history so far and the latest tool results (the whole `messages` array).

</details>

### 6. What are "reasoning" and "action" in the code?
<details><summary>Show answer</summary>

Reasoning = the model's response choosing a tool (or deciding to answer). Action = your code running the chosen tool and producing a `tool_result`.

</details>

### 7. What is an "observation"?
<details><summary>Show answer</summary>

The result of an action (the `tool_result`) that is fed back to the model so its next decision is better informed.

</details>

### 8. What is the difference between a workflow and an agent?
<details><summary>Show answer</summary>

Workflow: you fix the steps in code. Agent: the model chooses the steps at run time. Prefer a workflow when the steps are known: it is cheaper and more predictable.

</details>

### 9. How does the loop know the agent has finished?
<details><summary>Show answer</summary>

The response contains no tool request (`stop_reason` is `end_turn`), so the model believes the goal is met and returns text.

</details>

### 10. Name the four ways an agent loop can end.
<details><summary>Show answer</summary>

Goal reached, max iterations hit, stuck in a repeated call, budget exceeded or fatal error.

</details>

### 11. Why do you need a token budget if you already have an iteration cap?
<details><summary>Show answer</summary>

The history is resent every iteration, so each iteration costs more than the last. A few big tool results can blow the budget well before the iteration cap.

</details>

### 12. How do you detect an agent that is stuck?
<details><summary>Show answer</summary>

Track `toolName + arguments`. If the same call repeats (for example 3 times), nudge once with a message, then stop with `repeated_call`.

</details>

### 13. The loop hits the iteration cap. What should you return?
<details><summary>Show answer</summary>

A clear `max_iterations` stop reason and whatever progress was made. Never present it as a successful answer.

</details>

### 14. Spot the bug: `for (;;) { const res = await llm(messages); ... }`
<details><summary>Show answer</summary>

No iteration cap. If the model keeps requesting tools the loop never ends and the cost grows unbounded. Use `for (let i = 1; i <= MAX; i++)`.

</details>

### 15. Spot the bug: the second API call fails with a `tool_result` that has no matching `tool_use`.
<details><summary>Show answer</summary>

The assistant message containing the `tool_use` block wasn't appended to `messages` before the `tool_result` message.

</details>

### 16. Name the three layers of error handling in an agent.
<details><summary>Show answer</summary>

Tool errors (return `is_error: true`), agent errors (unknown tool, loops: validate and detect), and system errors (API or network: retry with backoff, then stop with `api_error`).

</details>

### 17. Why sandbox a `read_file` tool?
<details><summary>Show answer</summary>

Otherwise the model (or a prompt injected via file content) could request `../../secrets.txt`. Resolve the path and refuse anything outside the allowed folder.

</details>

### 18. Why keep tool outputs small?
<details><summary>Show answer</summary>

Every result is added to the history and resent each iteration. Big outputs eat the context window and raise cost. Truncate, paginate or summarize.

</details>

### 19. Scenario: your agent answers "done" but the task wasn't actually completed. What can you add?
<details><summary>Show answer</summary>

A verification step: check the result with code (run the tests, validate the format) or a second cheap model call, before accepting the final answer.

</details>

### 20. Scenario: the agent keeps calling `read_file("report.txt")` and the file doesn't exist. How should the system respond?
<details><summary>Show answer</summary>

The tool returns `is_error: true` with a helpful message ("not found; use list_files"). If the same call repeats, the repeat detector nudges, then stops with `repeated_call`.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: An agent is just an LLM with a longer prompt.
2. Which `stop_reason` tells you the model wants to use a tool?
3. Give two reasons the iteration limit alone is not enough.
4. What should `run()` return besides the answer, so you can debug?
5. When would you choose a workflow over an agent?

<details><summary>Answers</summary>

1. False — an agent is an LLM in a loop with tools, memory and stop conditions.
2. `tool_use` (`end_turn` means it is finished).
3. History grows each turn (token cost); the same call can repeat inside the limit; API errors; time limits (any two).
4. The stop reason, iteration count and tokens used (and ideally a trace of the steps).
5. When the steps are known in advance and predictability and cost matter more than flexibility.

</details>

🔁 **Spaced repetition:** review again on **Day 7**, **Day 9** and **Day 13**.
