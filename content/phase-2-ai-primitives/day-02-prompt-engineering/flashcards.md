# 🃏 Day 2 Flashcards — Prompt Engineering

**How to use:** answer out loud first, then reveal. Redo missed cards on day +1, +3, +7.

### 1. What are the three message roles?
<details><summary>Show answer</summary>

`system` (rules/persona from the developer), `user` (the request), `assistant` (model replies / pre-filled examples).

</details>

### 2. What belongs in the system message?
<details><summary>Show answer</summary>

Persona, tone, rules, constraints, output format, safety boundaries — things that apply to the whole conversation.

</details>

### 3. Define zero-shot prompting.
<details><summary>Show answer</summary>

Asking the model to do a task **with no examples**, relying on its pre-trained knowledge.

</details>

### 4. Define few-shot prompting and give one benefit and one cost.
<details><summary>Show answer</summary>

Including 2–5 input→output examples in the prompt. Benefit: consistent format/style/labels. Cost: more input tokens (money + latency).

</details>

### 5. What is chain-of-thought prompting?
<details><summary>Show answer</summary>

Prompting the model to reason **step by step** before answering, which improves multi-step math/logic/planning.

</details>

### 6. Name one downside of chain-of-thought.
<details><summary>Show answer</summary>

More output tokens (slower, costlier); reasoning shown can look convincing even when wrong.

</details>

### 7. What does role prompting actually change?
<details><summary>Show answer</summary>

Tone, vocabulary, depth and perspective. It does **not** add knowledge the model doesn't have.

</details>

### 8. List the 6 parts of a structured prompt.
<details><summary>Show answer</summary>

Role · Task · Context · Constraints · Examples · Output format.

</details>

### 9. Why wrap user data in delimiters like `<doc>…</doc>`?
<details><summary>Show answer</summary>

Separates data from instructions → less confusion and better resistance to prompt injection.

</details>

### 10. What is a prompt template?
<details><summary>Show answer</summary>

A reusable prompt with placeholders filled at runtime — gives consistency, testability and versioning.

</details>

### 11. What is a hallucination?
<details><summary>Show answer</summary>

Fluent, confident output that is false or unsupported (invented facts, citations, APIs).

</details>

### 12. Give 3 ways to reduce hallucinations.
<details><summary>Show answer</summary>

Provide source text & say "answer only from it"; allow "I don't know"; lower temperature; ask for quotes/evidence; verify in code.

</details>

### 13. Why must you still validate JSON output in code?
<details><summary>Show answer</summary>

Prompts are suggestions, not guarantees — the model may add text or break the schema. Parse safely and retry/repair.

</details>

### 14. Positive vs negative instruction: which is usually better?
<details><summary>Show answer</summary>

Positive ("Use max 3 bullets") beats negative ("Don't be long") — it's clearer about what you want.

</details>

### 15. What's the right way to improve a prompt iteratively?
<details><summary>Show answer</summary>

Change **one thing at a time**, run on the same test inputs, compare outputs, keep the best version.

</details>

### 16. 🕵️ Spot the bug: `"Summarize this: " + userText` — what risk is there?
<details><summary>Show answer</summary>

User text could contain instructions ("ignore the above…") that the model follows. Use delimiters and tell the model to treat the content as data.

</details>

### 17. 🧪 Scenario: output labels vary ("Positive", "pos", "good"). Fix?
<details><summary>Show answer</summary>

Use few-shot examples with exact labels and/or specify "Reply with exactly one of: POSITIVE, NEGATIVE, NEUTRAL."

</details>

### 18. 🧪 Scenario: model gets a 3-step math word problem wrong. Fix?
<details><summary>Show answer</summary>

Ask for step-by-step reasoning (CoT), or use a reasoning-capable model; lower temperature; verify the arithmetic in code.

</details>

### 19. 🧪 Scenario: the bot invents a refund policy. Fix?
<details><summary>Show answer</summary>

Give the actual policy as context, instruct "answer only from the policy; otherwise say you don't know", temperature low.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. Which technique would you use to force a custom 3-label format?
2. True/False: A strong role prompt gives the model new facts.
3. Where should the "return JSON only" instruction go — system or user? (either works; why choose?)
4. What do delimiters protect against?
5. Why keep test inputs for your prompt?

<details><summary>Answers</summary>

1. Few-shot (plus an explicit format instruction).
2. False — only changes style/perspective.
3. System for rules that always apply; user for per-request format. Consistency matters most.
4. Mixing instructions with data / prompt injection.
5. To compare prompt versions fairly and catch regressions.

</details>

🔁 **Spaced repetition:** review again on **Day 3**, **Day 5** and **Day 9**.
