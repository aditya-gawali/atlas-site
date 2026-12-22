# 🃏 Day 10 Flashcards — AI Workflow Patterns

**How to use:** cover the answer, say it aloud, then reveal. Redo missed cards on day +1, +3, +7.

### 1. Workflow vs agent: who decides the steps?
<details><summary>Show answer</summary>

Workflow: your code. Agent: the model, at run time.

</details>

### 2. What is routing?
<details><summary>Show answer</summary>

Classifying an input and sending it to a specialised handler with its own prompt, tools and model.

</details>

### 3. Name three ways to build a router.
<details><summary>Show answer</summary>

Rules (regex or keywords), an LLM classifier with an enum, or embedding similarity to examples.

</details>

### 4. Why does a router need an "unsure" path?
<details><summary>Show answer</summary>

A classifier will pick some label even when none fits. Low confidence or "other" should go to a person or a safe default.

</details>

### 5. When can tasks run in parallel?
<details><summary>Show answer</summary>

When none needs another's output and running them together has no conflicting side effects.

</details>

### 6. Sectioning vs voting?
<details><summary>Show answer</summary>

Sectioning runs different sub-tasks at once. Voting runs the same task several times and combines the answers.

</details>

### 7. `Promise.all` vs `Promise.allSettled`?
<details><summary>Show answer</summary>

`all` rejects as soon as one fails. `allSettled` waits for all and reports each result, so partial data survives.

</details>

### 8. What is a gate in a sequential workflow?
<details><summary>Show answer</summary>

A check between steps (usually code) that stops or redirects the flow, e.g. "delivered more than 30 days ago: not eligible".

</details>

### 9. What is human-in-the-loop?
<details><summary>Show answer</summary>

The workflow pauses for a person to approve, edit or take over, especially before irreversible or costly actions.

</details>

### 10. What does "fail closed" mean for approvals?
<details><summary>Show answer</summary>

If there is no clear approval (timeout, no terminal, unexpected input), the action does not happen.

</details>

### 11. Why is "always ask before refunding" in a system prompt not enough?
<details><summary>Show answer</summary>

The model can ignore it or be manipulated. The check must be enforced in code around the action.

</details>

### 12. What is idempotency and why here?
<details><summary>Show answer</summary>

Doing something twice has the same effect as once. Retries or double approvals must not refund twice.

</details>

### 13. What are the parts of a reflection loop?
<details><summary>Show answer</summary>

Generate, critique against clear criteria, revise, with a maximum number of rounds.

</details>

### 14. What makes reflection more trustworthy?
<details><summary>Show answer</summary>

Specific criteria and external signals such as tests, compilers or schema validation, instead of vague self-opinion.

</details>

### 15. Give one advantage and one weakness of plan-and-execute.
<details><summary>Show answer</summary>

Advantage: the plan can be checked before anything runs. Weakness: it adapts poorly to surprises unless you re-plan.

</details>

### 16. How do you keep a model-written plan safe?
<details><summary>Show answer</summary>

Allowlist actions, validate with a schema, cap the number of steps, check permissions per step, and require approval for sensitive ones.

</details>

### 17. Spot the bug: `issueRefund(modelOutput.amount, modelOutput.customerId)`
<details><summary>Show answer</summary>

Amount and identity come from the model, which can be wrong or manipulated. Take them from the database and the login session.

</details>

### 18. Spot the bug: `while (!review.pass) { draft = await revise(draft, review.feedback); review = await critique(draft); }`
<details><summary>Show answer</summary>

No cap. A critic that never passes loops forever and burns money. Limit the rounds.

</details>

### 19. Scenario: a support bot must classify, look up orders, and sometimes refund. Agent or workflow?
<details><summary>Show answer</summary>

Workflow: the paths are known and the actions are sensitive. Use routing, coded rules and an approval gate.

</details>

### 20. Scenario: approvers now approve 99% of requests without reading. What do you change?
<details><summary>Show answer</summary>

Gate only higher-risk cases (large amounts, unusual patterns), show clearer facts, and audit a sample of the low-risk ones.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: Parallel model calls reduce token cost.
2. Which pattern sends a billing question and a bug report to different prompts?
3. What should happen if the approval prompt gets no answer?
4. Name one thing that should be decided by code rather than the model.
5. In plan-and-execute, what happens between planning and executing?

<details><summary>Answers</summary>

1. False — they reduce waiting time; you still pay for every call.
2. Routing.
3. The action is not performed (fail closed).
4. Business rules, permissions, amounts or the route table (any one).
5. The plan is validated (and optionally approved).

</details>

🔁 **Spaced repetition:** review again on **Day 11**, **Day 13** and **Day 17**.
