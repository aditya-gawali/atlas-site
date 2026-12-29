# 🃏 Day 14 Flashcards — Knowledge Base + Research Agent

**How to use:** cover the answer, say it aloud, then reveal.

### 1. What are the two main paths in a RAG app?
<details><summary>Show answer</summary>

Ingestion (prepare documents) and query (retrieve and answer).

</details>

### 2. Why store the page number with each chunk?
<details><summary>Show answer</summary>

So citations point to a place a person can check.

</details>

### 3. Why is search a tool here?
<details><summary>Show answer</summary>

The model can decide when to search, rephrase and search again.

</details>

### 4. What is the research agent?
<details><summary>Show answer</summary>

A sub-agent with its own instructions, tools and step limit, called as a tool.

</details>

### 5. When should it not be used?
<details><summary>Show answer</summary>

For simple lookups: it costs more calls and time.

</details>

### 6. Name the two kinds of memory in the app.
<details><summary>Show answer</summary>

The saved conversation and long-term remembered facts.

</details>

### 7. Why send only the last 20 messages to the model?
<details><summary>Show answer</summary>

To limit context size and cost.

</details>

### 8. Which action needs approval, and why?
<details><summary>Show answer</summary>

Deleting a document, because it cannot be undone.

</details>

### 9. What is prompt injection from documents?
<details><summary>Show answer</summary>

Text in a file that tries to give the model instructions.

</details>

### 10. Is "treat documents as data" enough protection?
<details><summary>Show answer</summary>

No. Sensitive actions also need checks in code and approval.

</details>

### 11. Spot the bug: search returns nonsense after changing the embedding model.
<details><summary>Show answer</summary>

Old and new vectors aren't comparable. Re-upload the documents.

</details>

### 12. Spot the bug: a scanned PDF adds zero chunks.
<details><summary>Show answer</summary>

It has images, not text. It needs OCR.

</details>

### 13. What can a citation still get wrong?
<details><summary>Show answer</summary>

The passage may not actually support the claim.

</details>

### 14. Name three things to add before deployment.
<details><summary>Show answer</summary>

Authentication, per-user data separation, rate limits, server-side history.

</details>

### 15. Scenario: answers are wrong. What do you check first?
<details><summary>Show answer</summary>

The retrieved passages. If the right one is missing, fix retrieval before the prompt.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: the model is retrained on your uploaded files.
2. Which file holds the tools?
3. What limits the research loop?
4. What happens on re-uploading a file with the same name?
5. Which database is used?

<details><summary>Answers</summary>

1. False.
2. `lib/agent.ts`.
3. A 6-step limit.
4. It replaces the earlier version.
5. SQLite.

</details>

🔁 **Spaced repetition:** review again on **Day 15**, **Day 17** and **Day 21**.
