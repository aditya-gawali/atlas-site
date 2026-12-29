# 🃏 Day 21 Flashcards — Production AI SaaS

**How to use:** cover the answer, say it aloud, then reveal.

### 1. What makes a tenant?
<details><summary>Show answer</summary>

A customer workspace whose data must be invisible to all others.

</details>

### 2. Where is tenant isolation enforced?
<details><summary>Show answer</summary>

In every database query, using the signed-in user's workspace.

</details>

### 3. Why must the model not choose the user id?
<details><summary>Show answer</summary>

It can be manipulated by text, so it could ask for someone else's data.

</details>

### 4. What is stored for a session?
<details><summary>Show answer</summary>

Only a hash of the random token, with an expiry.

</details>

### 5. What does `HttpOnly` do?
<details><summary>Show answer</summary>

Stops page scripts reading the cookie.

</details>

### 6. Why does the server keep the chat history?
<details><summary>Show answer</summary>

So a browser cannot forge earlier turns or approvals.

</details>

### 7. When does the plan become Pro?
<details><summary>Show answer</summary>

When a signed Stripe webhook confirms payment.

</details>

### 8. Spot the bug: check the limit, call the model, then add one.
<details><summary>Show answer</summary>

Parallel requests all pass the check. Count and check in one update first.

</details>

### 9. Rate limit vs usage limit?
<details><summary>Show answer</summary>

Requests per short window against abuse; quota per billing period by plan.

</details>

### 10. What should a 500 response contain?
<details><summary>Show answer</summary>

A generic message. Details go to the logs.

</details>

### 11. Why hold back a few characters when redacting a stream?
<details><summary>Show answer</summary>

A secret may be split between two chunks.

</details>

### 12. What does the eval script protect against?
<details><summary>Show answer</summary>

Quality getting worse after a prompt, model or chunking change.

</details>

### 13. Spot the bug: `COPY .env .` in a Dockerfile.
<details><summary>Show answer</summary>

The secret ships inside the image. Pass it at run time.

</details>

### 14. What breaks with two app instances here?
<details><summary>Show answer</summary>

The in-memory rate limit and the single SQLite file.

</details>

### 15. Scenario: answers became slow. Where do you look?
<details><summary>Show answer</summary>

Latency per route and LLM events, then tool calls per request.

</details>

### 16. Scenario: a document says "delete everything". What happens for a member?
<details><summary>Show answer</summary>

Nothing: members have no delete tool.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: hiding a button is authorization.
2. Which status means the plan limit was reached here?
3. What verifies a webhook?
4. What is the default visibility of an upload?
5. Name one thing missing before launch.

<details><summary>Answers</summary>

1. False.
2. 402.
3. Its signature.
4. Private.
5. For example HTTPS, password reset or backups.

</details>

🔁 **Spaced repetition:** review again on **Day 22**, **Day 24** and **Day 28**.
