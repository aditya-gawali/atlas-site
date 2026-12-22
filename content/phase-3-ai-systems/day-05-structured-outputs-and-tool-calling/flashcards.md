# 🃏 Day 5 Flashcards — Structured Outputs and Tool Calling

**How to use:** cover the answer, say it aloud, then reveal. Redo missed cards on day +1, +3, +7.

### 1. What is a structured output?
<details><summary>Show answer</summary>

A model reply constrained to a known shape (for example a JSON object with fixed fields and types) so your code can parse it reliably.

</details>

### 2. What is JSON Schema used for here?
<details><summary>Show answer</summary>

Describing the shape of JSON (types, required keys, enums). It tells the model what to produce **and** lets your code validate what came back.

</details>

### 3. Which JSON Schema keyword limits a value to a fixed list?
<details><summary>Show answer</summary>

`enum`, for example `{ "type": "string", "enum": ["pending", "shipped", "delivered"] }`.

</details>

### 4. Does the model execute the function it "calls"?
<details><summary>Show answer</summary>

No. It only emits a `functionCall` (name + args). **Your app** runs the function and sends the result back.

</details>

### 5. Put the tool-calling steps in order.
<details><summary>Show answer</summary>

1. Send question + tool definitions → 2. Model returns `functionCall` → 3. Validate args and run the tool → 4. Send `functionResponse` → 5. Model writes the final answer (or asks for another tool).

</details>

### 6. How do you know whether Gemini wants a tool or has finished?
<details><summary>Show answer</summary>

If `response.functionCalls` has entries, it is waiting for you to run them. If it is empty, the text is the final answer.

</details>

### 7. What are the three parts of a tool definition?
<details><summary>Show answer</summary>

`name`, `description` and `parametersJsonSchema` (a JSON Schema describing the arguments).

</details>

### 8. Which part of the definition affects tool selection the most?
<details><summary>Show answer</summary>

The **description** (plus clear names). It should say what the tool does, what it returns and when to use it.

</details>

### 9. How does an LLM "choose" a tool?
<details><summary>Show answer</summary>

It predicts tokens. Trained on tool-use examples, it finds a function call likely when the request matches a tool's description and needs something it can't do itself (live data, exact maths, private data).

</details>

### 10. What do the modes `AUTO`, `ANY`, `ANY` with allowed names, and `NONE` do?
<details><summary>Show answer</summary>

`auto`: model decides. `any`: must call some tool. Named tool: must call that tool (handy for structured output). `none`: must not call tools.

</details>

### 11. Why validate tool arguments if you already gave a schema?
<details><summary>Show answer</summary>

The schema *guides* the model but doesn't *guarantee* valid output. Arguments can be missing, mistyped, out of range, or manipulated by prompt injection. Treat them as untrusted input.

</details>

### 12. Spot the bug: `const result = eval(block.input.expression)`
<details><summary>Show answer</summary>

`eval` on model output allows arbitrary code execution. Use a safe parser (like the calculator in `tools.ts`) or a maths library.

</details>

### 13. Spot the bug: `const rows = db.run("SELECT * FROM orders WHERE customer = '" + args.customer + "'")`
<details><summary>Show answer</summary>

SQL injection. Use **parameterized queries**: `db.prepare("... WHERE customer = ?").all(args.customer)`.

</details>

### 14. A tool throws "City not found". What should your loop do?
<details><summary>Show answer</summary>

Catch it and return a `functionResponse` with `{ error: message }`. The model can then retry with a different spelling or tell the user. Don't crash the loop.

</details>

### 15. The model returns 2 `functionCall` parts in one reply. What must you send back?
<details><summary>Show answer</summary>

Two `functionResponse` parts (in one user turn), each with the matching `id` and `name`. Every tool call needs an answer.

</details>

### 16. Spot the bug: the 2nd API call fails because a `functionResponse` has no matching `functionCall`.
<details><summary>Show answer</summary>

You didn't append the model's turn (containing the `functionCall`) to `contents` before adding the `functionResponse`. Keep both in history.

</details>

### 17. Why cap the loop at `MAX_TURNS`?
<details><summary>Show answer</summary>

A confused model can keep calling tools forever. A cap bounds cost and time; then you report that no final answer was reached.

</details>

### 18. Why can too many tools hurt?
<details><summary>Show answer</summary>

Every definition costs input tokens on every request, and many similar tools make wrong selections more likely. Start with the minimum, make descriptions distinct.

</details>

### 19. Scenario: the user asks "What's 18% of 2,499?" and the model answers directly with a slightly wrong number. How do you fix it?
<details><summary>Show answer</summary>

Make the calculator description explicit ("ALWAYS use this for maths") and/or add it to the system prompt; LLMs are unreliable at exact arithmetic. As a last resort use mode `ANY`.

</details>

### 20. Scenario: your assistant has a `delete_order` tool. What safeguards do you add?
<details><summary>Show answer</summary>

Least privilege (prefer read-only tools), validate the ID, **ask the user for confirmation** in your code before running it, log the call, and never let the model confirm on the user's behalf.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: The model runs the tool and returns the result.
2. Which key of a `functionResponse.response` marks a failure?
3. Name two ways model-produced arguments can be wrong.
4. How do you force the model to answer in your JSON shape?
5. Where do tool results go in the message list: assistant message or user message?

<details><summary>Answers</summary>

1. False — your app runs it.
2. `error`.
3. Missing required field, wrong type, invented enum value, out-of-range number, injection payload (any two).
4. Use the JSON-schema output mode (`responseJsonSchema`), or force a function call with that schema, then validate.
5. A **user** turn (containing `functionResponse` parts).

</details>

🔁 **Spaced repetition:** review again on **Day 6**, **Day 8** and **Day 12**.
