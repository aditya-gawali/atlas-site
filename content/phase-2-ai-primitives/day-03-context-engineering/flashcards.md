# 🃏 Day 3 Flashcards — Context Engineering

**How to use:** answer out loud first, then reveal. Redo missed cards on day +1, +3, +7.

### 1. What is context engineering?
<details><summary>Show answer</summary>

Deciding **everything the model sees** in a request — system prompt, history, retrieved data, tool results, question — and managing it within limits.

</details>

### 2. How is it different from prompt engineering?
<details><summary>Show answer</summary>

Prompt engineering = wording one instruction well. Context engineering = curating the whole window (what, how much, in which order).

</details>

### 3. What shares the context window budget?
<details><summary>Show answer</summary>

System prompt, summary, history, documents, the new question **and** the model's output.

</details>

### 4. Why is the chat API "stateless"?
<details><summary>Show answer</summary>

The model keeps nothing between calls; your app must store and resend relevant history every time.

</details>

### 5. Short-term vs long-term context?
<details><summary>Show answer</summary>

Short-term = what's inside the current prompt (limited by tokens). Long-term = stored outside (DB, summaries, vector store) and retrieved when relevant.

</details>

### 6. Name 4 history-management strategies.
<details><summary>Show answer</summary>

Full history · sliding window · summary + recent turns · retrieval-based memory.

</details>

### 7. Drawback of a sliding window?
<details><summary>Show answer</summary>

It forgets early information (e.g. the user's budget given in turn 1).

</details>

### 8. What is a rolling summary?
<details><summary>Show answer</summary>

A summary that is repeatedly updated: new summary = previous summary + messages that just aged out of the window.

</details>

### 9. What should a summarization prompt tell the model to keep?
<details><summary>Show answer</summary>

Names, numbers, decisions, preferences, open questions; drop small talk; set a max length.

</details>

### 10. Why are summaries risky?
<details><summary>Show answer</summary>

They're **lossy** — details/numbers can vanish or be altered. Keep exact facts in a structured list and keep recent turns verbatim.

</details>

### 11. Why reserve tokens for output?
<details><summary>Show answer</summary>

Input + output must fit the window. If input fills it, the reply is cut off or the request fails.

</details>

### 12. How do you count tokens accurately vs roughly?
<details><summary>Show answer</summary>

Accurately: the provider's token-count endpoint/tokenizer. Roughly: `characters / 4` for English.

</details>

### 13. Why does cost grow quickly in long chats?
<details><summary>Show answer</summary>

Each turn resends all earlier turns, so total tokens grow roughly **quadratically**. Summaries/caching reduce it.

</details>

### 14. Give 3 reasons irrelevant context lowers answer quality.
<details><summary>Show answer</summary>

Dilution of attention, distraction/conflicting info, "lost in the middle", plus higher cost/latency and injection risk.

</details>

### 15. Where do you put key instructions/facts in a long prompt?
<details><summary>Show answer</summary>

Instructions at the start; critical facts and the final question near the end. Avoid burying them mid-context.

</details>

### 16. 🕵️ Spot the bug: after trimming, API errors say messages must start with a user turn.
<details><summary>Show answer</summary>

Trimming left an `assistant` message first. Drop leading assistant messages so roles alternate starting with `user`.

</details>

### 17. 🧪 Scenario: a support bot forgets the order ID mentioned 30 turns ago.
<details><summary>Show answer</summary>

Store **pinned facts** (order ID) outside the summary and inject them every request; don't rely on summarization.

</details>

### 18. 🧪 Scenario: 100-page PDF + question. What do you do instead of pasting everything?
<details><summary>Show answer</summary>

Chunk the document, retrieve only relevant chunks (RAG), cap how many are sent, and keep the question at the end.

</details>

### 19. 🧪 Scenario: window = 8,000 tokens, `max_tokens` = 1,000, system = 500. What's left for history + question?
<details><summary>Show answer</summary>

8,000 − 1,000 − 500 = **6,500 tokens**.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: A bigger context window always gives better answers.
2. Which message should NEVER be summarized away immediately — the oldest or the newest user turn?
3. What is the last-resort strategy when summarizing isn't enough?
4. Why use a cheaper model for summarization?
5. Name one thing to store as a pinned fact.

<details><summary>Answers</summary>

1. False — cost, latency and distraction grow.
2. The newest.
3. Hard-trim the oldest messages (keeping role alternation).
4. It's a simple task; saves cost and latency.
5. User name, budget, order ID, language preference, etc.

</details>

🔁 **Spaced repetition:** review again on **Day 4**, **Day 6** and **Day 10**.
