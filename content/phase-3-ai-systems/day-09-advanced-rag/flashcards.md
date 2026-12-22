# 🃏 Day 9 Flashcards — Advanced RAG

**How to use:** cover the answer, say it aloud, then reveal. Redo missed cards on day +1, +3, +7.

### 1. Where do most basic RAG failures happen?
<details><summary>Show answer</summary>

In retrieval: the right passage is missed, ranked too low, outdated or split badly.

</details>

### 2. How do you choose a chunk size?
<details><summary>Show answer</summary>

By experiment: ingest with several sizes, run a golden set, compare hit rate and context tokens, then pick the smallest size that keeps quality high.

</details>

### 3. What is the cost of too much overlap?
<details><summary>Show answer</summary>

Near-duplicate chunks fill the top-k, crowding out other information and wasting tokens.

</details>

### 4. What is a contextual chunk header?
<details><summary>Show answer</summary>

Title and section added to a chunk before indexing, e.g. `Leave Policy > Sick leave: ...`, so it stays meaningful on its own.

</details>

### 5. Why filter by metadata before ranking?
<details><summary>Show answer</summary>

It removes chunks that cannot be right (wrong year, product or permission), so near-identical outdated text can't win.

</details>

### 6. Why must permission filters come from your code, not the model?
<details><summary>Show answer</summary>

The model or user text can be wrong or manipulated. Access must be derived from the authenticated user and always applied.

</details>

### 7. When does keyword search beat semantic search?
<details><summary>Show answer</summary>

Exact tokens: error codes, product names, IDs, rare terms. Example: `NL-4012` vs `NL-5003`.

</details>

### 8. When does semantic search beat keyword search?
<details><summary>Show answer</summary>

Paraphrases and synonyms: "my laptop got taken" should match "lost or stolen devices".

</details>

### 9. What three ideas make up BM25?
<details><summary>Show answer</summary>

Rare words count more (IDF), repeated words count more with diminishing returns, and long documents are penalised.

</details>

### 10. Why not just add BM25 and cosine scores?
<details><summary>Show answer</summary>

They are on different scales, so one dominates. Fuse by rank (RRF) or normalise first.

</details>

### 11. A chunk is ranked 1st by keyword and 3rd by semantic search. What is its RRF score (k = 60)?
<details><summary>Show answer</summary>

1/(60+1) + 1/(60+3) = 0.01639 + 0.01587 ≈ 0.0323.

</details>

### 12. Bi-encoder vs cross-encoder?
<details><summary>Show answer</summary>

Bi-encoder embeds question and chunk separately (fast, pre-computable). Cross-encoder reads them together (more accurate, slower; used to rerank a shortlist).

</details>

### 13. What can reranking not fix?
<details><summary>Show answer</summary>

A chunk the first-stage search never returned. Retrieve a wide enough shortlist first.

</details>

### 14. What do Hit@3 and MRR measure?
<details><summary>Show answer</summary>

Hit@3: share of questions with the right chunk in the top 3. MRR: average of 1/rank of the right chunk (0 if missing).

</details>

### 15. Why evaluate retrieval and generation separately?
<details><summary>Show answer</summary>

A wrong answer can come from bad retrieval or bad use of good sources. Each needs a different fix.

</details>

### 16. What is HyDE?
<details><summary>Show answer</summary>

The LLM writes a hypothetical answer; you embed that and search with it, because answers often resemble documents more than questions do.

</details>

### 17. Spot the bug: the tokenizer splits `NL-4012` into `nl` and `4012`, and the wrong error page ranks first. Why?
<details><summary>Show answer</summary>

`nl` matches every code, weakening the exact match. Keep hyphenated codes as single tokens.

</details>

### 18. Spot the bug: the app rewrites the question and then asks the LLM to answer the rewritten text.
<details><summary>Show answer</summary>

Rewrites can drift. Use the rewrite for **search** only, and answer the user's original question.

</details>

### 19. Scenario: the bot quotes the 2024 leave policy. Name two fixes.
<details><summary>Show answer</summary>

Filter by `year` or a `status: current` field, or remove superseded documents from the index. Also tell the model to prefer newer sources.

</details>

### 20. Scenario: reranking improves Hit@1 by 0.05 but doubles latency and cost. What do you do?
<details><summary>Show answer</summary>

Check the gain is real on a larger golden set, then weigh it against user needs. Consider a cheaper reranker, or reranking only when search scores are uncertain.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: Hybrid search needs both score types on the same scale when using RRF.
2. Which metric says how high the right chunk ranked?
3. Name one query type where keyword search is the better choice.
4. How many model calls can rewriting plus reranking add to one question?
5. What should happen when a metadata filter leaves no chunks?

<details><summary>Answers</summary>

1. False — RRF uses ranks only.
2. MRR (mean reciprocal rank).
3. Error codes, IDs, names or other exact terms.
4. Two (one rewrite and one LLM rerank), plus the final answer call.
5. Tell the user nothing matched (or relax optional filters). Never relax permission filters.

</details>

🔁 **Spaced repetition:** review again on **Day 10**, **Day 12** and **Day 16**.
