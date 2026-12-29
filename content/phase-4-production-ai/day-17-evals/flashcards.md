# 🃏 Day 17 Flashcards — Evals

**How to use:** cover the answer, say it aloud, then reveal.

### 1. What are the four parts of an eval?
<details><summary>Show answer</summary>

Cases, the system under test, a grader and a score (with the failures).

</details>

### 2. Why does `toBe()` fail for LLM answers?
<details><summary>Show answer</summary>

Many wordings are correct and output varies between runs.

</details>

### 3. What is a golden dataset?
<details><summary>Show answer</summary>

Questions with trusted expected answers, taken from the real source material.

</details>

### 4. Why include unanswerable questions?
<details><summary>Show answer</summary>

To test that the app says "not covered" instead of inventing an answer.

</details>

### 5. Faithfulness vs correctness?
<details><summary>Show answer</summary>

Faithful: supported by the retrieved text. Correct: matches the truth you expect. An old document gives faithful but wrong answers.

</details>

### 6. Faithfulness vs relevance?
<details><summary>Show answer</summary>

Faithfulness compares answer with context. Relevance compares answer with question.

</details>

### 7. What is Hit@3?
<details><summary>Show answer</summary>

The share of questions where a right passage is among the top 3 results.

</details>

### 8. First right passage is at ranks 1, 4 and never. MRR?
<details><summary>Show answer</summary>

(1 + 0.25 + 0) / 3 ≈ 0.42.

</details>

### 9. Recall@k: one of two needed phrases is found. Score?
<details><summary>Show answer</summary>

0.5 for that question. Hit@k would count it as 1.

</details>

### 10. Name two biases of LLM judges.
<details><summary>Show answer</summary>

Favouring their own model's style, and favouring longer answers.

</details>

### 11. How do you know the judge is usable?
<details><summary>Show answer</summary>

Grade a sample yourself and measure how often the judge agrees.

</details>

### 12. What is a regression test for AI?
<details><summary>Show answer</summary>

Re-run the dataset after a change and compare with a saved baseline, case by case.

</details>

### 13. What must stay fixed when comparing two models?
<details><summary>Show answer</summary>

Dataset, prompt, retrieval, tools and judge. Only the model changes.

</details>

### 14. Spot the bug: Hit@5 is 100% on a 5-chunk collection.
<details><summary>Show answer</summary>

Every chunk is returned, so the metric cannot fail. Use smaller k or more documents.

</details>

### 15. Spot the bug: faithfulness is 100% but the bot answers "I don't know" to everything.
<details><summary>Show answer</summary>

False refusal was not measured. Track it with correct abstention.

</details>

### 16. Scenario: the right passage is rank 1, the answer is wrong. What do you fix?
<details><summary>Show answer</summary>

Generation: prompt or model. Retrieval is fine.

</details>

### 17. Scenario: the right passage is never retrieved. Will a bigger model help?
<details><summary>Show answer</summary>

Unlikely. Fix chunking, search or k.

</details>

### 18. Scenario: model B scores 2 points higher on 37 cases. Switch?
<details><summary>Show answer</summary>

Not on that alone: it is less than one case. Repeat, add cases, compare cost and latency.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: a faithful answer is always correct.
2. Which grader is cheapest?
3. Which latency number describes the slow tail?
4. MRR when the right passage is always rank 2?
5. Where should new test cases come from?

<details><summary>Answers</summary>

1. False: the source may be wrong or irrelevant.
2. A code check.
3. p95.
4. 0.5.
5. Real failures and real user questions.

</details>

🔁 **Spaced repetition:** review again on **Day 18**, **Day 20** and **Day 24**.
