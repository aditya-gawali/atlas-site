# 🃏 Day 11 Flashcards — LangChain JS

**How to use:** cover the answer, say it aloud, then reveal.

### 1. Why do AI frameworks exist?
<details><summary>Show answer</summary>

To standardise repeated parts (models, tools, retrieval, loops) so you write less plumbing and can swap providers.

</details>

### 2. Name one good reason not to use one.
<details><summary>Show answer</summary>

A simple call doesn't need it; the extra layer adds things to learn, debug and upgrade.

</details>

### 3. What is a Runnable?
<details><summary>Show answer</summary>

A component with `invoke`, `batch` and `stream`.

</details>

### 4. What does `a.pipe(b)` do?
<details><summary>Show answer</summary>

Feeds the output of `a` into `b`, giving a new Runnable.

</details>

### 5. What does `StringOutputParser` do?
<details><summary>Show answer</summary>

Turns the model's message object into a plain string.

</details>

### 6. What is a model integration?
<details><summary>Show answer</summary>

An adapter between LangChain's common interface and one provider's API.

</details>

### 7. Why keep model creation in one file?
<details><summary>Show answer</summary>

Switching or configuring providers then touches one place.

</details>

### 8. Spot the bug: a template contains a JSON example `{"a":1}` and fails.
<details><summary>Show answer</summary>

Braces are read as variables. Escape them as `{{ }}`.

</details>

### 9. What does `withStructuredOutput(schema)` return?
<details><summary>Show answer</summary>

A Runnable whose result is an object matching the schema.

</details>

### 10. `bindTools` vs `createAgent`?
<details><summary>Show answer</summary>

`bindTools` only lets the model request tools; you run the loop. `createAgent` runs the loop for you.

</details>

### 11. Where do the model's tool requests appear?
<details><summary>Show answer</summary>

In the reply's `tool_calls` array.

</details>

### 12. What is a `Document`?
<details><summary>Show answer</summary>

`pageContent` plus `metadata` such as the source file.

</details>

### 13. Spot the bug: the index is empty after restarting the app.
<details><summary>Show answer</summary>

`MemoryVectorStore` only lives in memory. Use a persistent store.

</details>

### 14. What did your Day 8 code do that the simple LangChain version doesn't?
<details><summary>Show answer</summary>

Persist vectors, skip unchanged files and validate citations.

</details>

### 15. Scenario: answers got worse after changing models. Why is that possible with a framework?
<details><summary>Show answer</summary>

The interface is the same, but model behaviour isn't. Re-test prompts and retrieval.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: LangChain removes the need to validate tool permissions.
2. Which method processes many inputs?
3. Which component splits documents?
4. What limits a runaway agent loop here?
5. Which package holds the base types?

<details><summary>Answers</summary>

1. False.
2. `batch`.
3. A text splitter such as `RecursiveCharacterTextSplitter`.
4. `recursionLimit`.
5. `@langchain/core`.

</details>

🔁 **Spaced repetition:** review again on **Day 12**, **Day 14** and **Day 18**.
