# 🃏 Day 20 Flashcards — Fine-Tuning and SaaS

**How to use:** cover the answer, say it aloud, then reveal.

### 1. What does fine-tuning change that prompting does not?
<details><summary>Show answer</summary>

The model's weights. A prompt only changes the input.

</details>

### 2. Today's prices are in a document that changes daily. RAG or fine-tuning?
<details><summary>Show answer</summary>

RAG. It reads the current document and can cite it.

</details>

### 3. What is SFT?
<details><summary>Show answer</summary>

Training on pairs of input and the exact output you want.

</details>

### 4. What is JSONL?
<details><summary>Show answer</summary>

A text file with one complete JSON object per line.

</details>

### 5. Why hold out an evaluation set?
<details><summary>Show answer</summary>

To measure behaviour on unseen input and catch memorisation.

</details>

### 6. What does LoRA train?
<details><summary>Show answer</summary>

Two small matrices added to chosen layers. The original weights stay frozen.

</details>

### 7. What does the Q in QLoRA add?
<details><summary>Show answer</summary>

The frozen base model is loaded in 4-bit, so it needs much less memory.

</details>

### 8. What is overfitting?
<details><summary>Show answer</summary>

Doing very well on training data and worse on new data.

</details>

### 9. What is multi-tenancy?
<details><summary>Show answer</summary>

One application serving many customer organisations with their data kept apart.

</details>

### 10. Authentication vs authorization, with status codes?
<details><summary>Show answer</summary>

Authentication: who you are (`401` if unknown). Authorization: what you may do (`403` if not allowed).

</details>

### 11. Spot the bug: `SELECT * FROM documents WHERE id = ?` in a SaaS.
<details><summary>Show answer</summary>

No tenant filter: anyone can read any id. Add `AND org_id = ?` from the session.

</details>

### 12. Why hash passwords with a slow, salted function?
<details><summary>Show answer</summary>

A stolen database is then expensive to crack, and equal passwords look different.

</details>

### 13. Why must the webhook handler use the raw body?
<details><summary>Show answer</summary>

The signature is computed over the exact bytes. Re-formatted JSON fails verification.

</details>

### 14. Stripe delivers the same event twice. What should happen?
<details><summary>Show answer</summary>

Nothing extra. Store processed event ids and make handling safe to repeat.

</details>

### 15. Quota vs rate limit?
<details><summary>Show answer</summary>

Quota: total per billing period. Rate limit: speed per second or minute (`429`).

</details>

### 16. How many requests can a full token bucket of size 10 take at once?
<details><summary>Show answer</summary>

10, then only as fast as it refills.

</details>

### 17. Scenario: a user opens the success URL without paying. What do they get?
<details><summary>Show answer</summary>

Nothing. Only a verified webhook and the subscription's status change the plan.

</details>

### 18. Scenario: your fine-tuned model scores 95% on JSON format but users complain. Next step?
<details><summary>Show answer</summary>

Add the real failing cases to the eval set, measure correctness too, and compare with the baseline.

</details>

### 19. Scenario: two requests arrive with one question left in the quota. How do you stop both passing?
<details><summary>Show answer</summary>

Check and increment in a single atomic database statement.

</details>

---

## 🧩 Mini quiz

1. Best tool for a consistent house style?
2. What is saved after LoRA training?
3. Where should the `org_id` for a query come from?
4. Which prefix marks a Stripe test secret key?
5. Which status code means "too many requests"?

<details><summary>Answers</summary>

1. Fine-tuning, after trying a good prompt.
2. A small adapter.
3. The server-side session.
4. `sk_test_`.
5. `429`.

</details>

🔁 **Spaced repetition:** review on day +1, +3 and +7.
