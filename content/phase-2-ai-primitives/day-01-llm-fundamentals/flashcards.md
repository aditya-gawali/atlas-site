# 🃏 Day 1 Flashcards — LLM Fundamentals

**How to use:** read the question, answer it *out loud*, then click to reveal. Mark cards you missed and redo them on day +1, +3 and +7.

### 1. What is an LLM in one sentence?
<details><summary>Show answer</summary>

A neural network with billions of parameters, trained on huge text data to **predict the next token** — repeated to generate text.

</details>

### 2. Which neural-network architecture powers almost all modern LLMs?
<details><summary>Show answer</summary>

The **Transformer**, built around **self-attention** (2017, *Attention Is All You Need*).

</details>

### 3. What does self-attention do?
<details><summary>Show answer</summary>

Lets each token look at other tokens in the input and weigh how relevant they are, e.g. linking "it" to "trophy" in a sentence.

</details>

### 4. What is a token?
<details><summary>Show answer</summary>

A chunk of text (word piece, punctuation, space+word) that the model reads. English: ~4 characters or ~¾ word per token.

</details>

### 5. Why do LLMs use sub-word tokens instead of whole words?
<details><summary>Show answer</summary>

A fixed vocabulary of pieces (via BPE) can build **any** word, including rare/new ones, without needing millions of entries.

</details>

### 6. Name 3 kinds of text that use *more* tokens than plain English.
<details><summary>Show answer</summary>

Non-English languages (e.g. Hindi), source code, long numbers, emojis/special characters.

</details>

### 7. What is an embedding?
<details><summary>Show answer</summary>

A vector (list of numbers) representing meaning. Similar meanings → vectors close together.

</details>

### 8. How do we measure how similar two embeddings are?
<details><summary>Show answer</summary>

**Cosine similarity** (1 = same direction/meaning, ~0 = unrelated).

</details>

### 9. Describe autoregressive generation.
<details><summary>Show answer</summary>

Predict one token → append it to the input → predict the next → repeat until a stop condition.

</details>

### 10. Why do LLMs hallucinate?
<details><summary>Show answer</summary>

They optimise for **plausible** next tokens from learned patterns, not for verified truth, and they don't look facts up unless given tools/context.

</details>

### 11. What does temperature control?
<details><summary>Show answer</summary>

How **random** the token choice is. Low → predictable/consistent; high → diverse/creative (and riskier).

</details>

### 12. When would you use temperature ≈ 0 vs ≈ 1?
<details><summary>Show answer</summary>

≈0: extraction, classification, code, factual Q&A. ≈1: brainstorming, creative writing, varied suggestions.

</details>

### 13. What is top-p (nucleus sampling)?
<details><summary>Show answer</summary>

Sample only from the smallest set of tokens whose cumulative probability ≥ p (e.g. 0.9), ignoring the unlikely tail.

</details>

### 14. What happens when `max_tokens` is reached?
<details><summary>Show answer</summary>

Generation **stops immediately**, possibly mid-sentence; `finishReason` = `MAX_TOKENS`. It's a cutoff, not a "write shorter" instruction.

</details>

### 15. What counts toward the context window?
<details><summary>Show answer</summary>

System prompt + chat history + new input + attached content **+ the model's output**, all in tokens.

</details>

### 16. Why must you resend chat history on each API call?
<details><summary>Show answer</summary>

The API is **stateless** — the model keeps no memory between requests. Your app supplies the history each time.

</details>

### 17. Closed API model vs open-weights model — one key trade-off?
<details><summary>Show answer</summary>

Closed: easiest + top quality, pay per token, vendor controls it. Open: full control and data privacy, but you manage hardware/hosting.

</details>

### 18. 🕵️ Spot the bug: "My answer is cut off after 3 lines but I asked for a full essay."
<details><summary>Show answer</summary>

`maxOutputTokens` is too small (check `finishReason === "MAX_TOKENS"`). Raise it and/or ask for a specific length.

</details>

### 19. 🧪 Scenario: You need the same JSON extraction result every time. Which settings?
<details><summary>Show answer</summary>

Temperature 0 (or very low), clear output-format instructions, enough `max_tokens`. (Day 2 adds structured prompting.)

</details>

### 20. 🧪 Scenario: A 2,000-word English text — roughly how many tokens?
<details><summary>Show answer</summary>

~2,000 ÷ 0.75 ≈ **2,700 tokens** (rule of thumb; real count depends on the tokenizer).

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. Is a bigger context window always better? Why/why not?
2. True/False: Temperature 0 guarantees byte-identical outputs.
3. Which part of a Transformer lets tokens exchange information?
4. You send 1,500 input tokens and get 500 output tokens. How many tokens count toward the window?
5. Which would you use to cut generation at a specific word: `max_tokens` or `stop_sequences`?

<details><summary>Answers</summary>

1. No — higher cost/latency and details can get "lost in the middle".
2. False — nearly deterministic, not guaranteed.
3. Self-attention.
4. 2,000.
5. `stop_sequences`.

</details>

🔁 **Spaced repetition:** review again on **Day 2**, **Day 4** and **Day 8**.
