# 🃏 Day 12 Flashcards — LangGraph

**How to use:** cover the answer, say it aloud, then reveal.

### 1. What are the three building blocks of a graph?
<details><summary>Show answer</summary>

State, nodes and edges.

</details>

### 2. What does a node return?
<details><summary>Show answer</summary>

Only the state keys it changes.

</details>

### 3. What is a reducer?
<details><summary>Show answer</summary>

The rule for merging an update into a state key, for example appending to a list.

</details>

### 4. What happens to a key without a reducer?
<details><summary>Show answer</summary>

The new value replaces the old one.

</details>

### 5. What does a conditional edge function return?
<details><summary>Show answer</summary>

The name of the next node (or `END`).

</details>

### 6. How do you make a loop?
<details><summary>Show answer</summary>

Point an edge back to an earlier node, with a condition that eventually stops it.

</details>

### 7. What is `recursionLimit`?
<details><summary>Show answer</summary>

A cap on graph steps that raises an error when exceeded. A safety net, not your stop logic.

</details>

### 8. What does a checkpointer do?
<details><summary>Show answer</summary>

Saves state after steps so a run can be resumed or inspected.

</details>

### 9. Why is `thread_id` needed?
<details><summary>Show answer</summary>

It identifies which saved run to continue.

</details>

### 10. How do you resume after `interrupt()`?
<details><summary>Show answer</summary>

Invoke with `new Command({ resume: value })` and the same `thread_id`.

</details>

### 11. Spot the bug: an email is sent twice around an approval.
<details><summary>Show answer</summary>

It is sent before `interrupt()` in the same node, which restarts on resume. Move it after, or to the next node.

</details>

### 12. Spot the bug: the app restarts and the paused run is gone.
<details><summary>Show answer</summary>

`MemorySaver` is in memory. Use a database checkpointer.

</details>

### 13. Where does the pause show up in `invoke`'s result?
<details><summary>Show answer</summary>

In the `__interrupt__` array.

</details>

### 14. Who should decide the path: model or code?
<details><summary>Show answer</summary>

The model may classify; your routing function chooses the edge.

</details>

### 15. Scenario: a two-step script with no branches. Graph or not?
<details><summary>Show answer</summary>

Not needed. Plain code is clearer.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: resuming continues from the exact line of `interrupt()`.
2. Name the two special node names.
3. Which object resumes a graph?
4. What stops the writer loop here?
5. What kind of checkpointer survives a restart?

<details><summary>Answers</summary>

1. False: the node restarts from the top.
2. `START` and `END`.
3. `Command`.
4. A passing review or the draft limit.
5. A database-backed one.

</details>

🔁 **Spaced repetition:** review again on **Day 13**, **Day 15** and **Day 19**.
