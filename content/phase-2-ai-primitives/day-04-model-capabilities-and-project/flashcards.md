# 🃏 Day 4 Flashcards — Model Capabilities + Project 1

**How to use:** answer out loud first, then reveal. Redo missed cards on day +1, +3, +7.

### 1. What is a vision model?
<details><summary>Show answer</summary>

A model that accepts **images** (with text) as input and answers about them — describing, reading text, explaining charts, comparing images.

</details>

### 2. How are images fed to an LLM?
<details><summary>Show answer</summary>

Converted into **tokens** (via patches) and placed in the same context as the text, so they use context window space and cost money.

</details>

### 3. How do you reduce image token cost?
<details><summary>Show answer</summary>

Resize/compress large images, crop to the relevant area, and don't resend images in history unnecessarily.

</details>

### 4. Name the two architectures for voice assistants.
<details><summary>Show answer</summary>

**Pipeline:** speech-to-text → LLM → text-to-speech. **Native audio:** an audio-capable model takes and returns speech directly.

</details>

### 5. One pro and con of the STT→LLM→TTS pipeline?
<details><summary>Show answer</summary>

Pro: works with any LLM, cheap, easy to debug. Con: higher latency and loses tone/emotion.

</details>

### 6. What does "multimodal" mean?
<details><summary>Show answer</summary>

Handling more than one type of data (text, image, audio, …) in one model.

</details>

### 7. Which usually costs more: input or output tokens?
<details><summary>Show answer</summary>

**Output tokens** are usually priced higher than input tokens.

</details>

### 8. Write the API cost formula.
<details><summary>Show answer</summary>

`cost = (input_tokens/1M) × input_price + (output_tokens/1M) × output_price`

</details>

### 9. Compute: 4,000 in + 1,000 out, input $2/1M, output $10/1M.
<details><summary>Show answer</summary>

4000/1e6×2 = $0.008; 1000/1e6×10 = $0.010 → **$0.018**.

</details>

### 10. What three dimensions do you compare models on?
<details><summary>Show answer</summary>

Quality, latency, cost.

</details>

### 11. Why is "time to first token" important?
<details><summary>Show answer</summary>

It decides how fast the UI *feels*; with streaming, users see text immediately even when the total takes longer.

</details>

### 12. When should you pick a smaller model?
<details><summary>Show answer</summary>

Simple, high-volume or real-time tasks: classification, extraction, routing, short summaries, simple chat.

</details>

### 13. When should you pick a larger model?
<details><summary>Show answer</summary>

Hard reasoning, complex code, ambiguous or high-stakes tasks where quality matters more than cost/latency.

</details>

### 14. What is a model router?
<details><summary>Show answer</summary>

Logic (often a small model) that sends easy requests to a cheap model and hard ones to a large model.

</details>

### 15. How should you decide which model to use in a project?
<details><summary>Show answer</summary>

Build a small test set, score outputs, start with the smallest model, upgrade only where it fails — measure quality, latency and cost.

</details>

### 16. 🕵️ Spot the bug: cost shows $0.00000 for every call in the project.
<details><summary>Show answer</summary>

Model prices in `models.ts` are unset (0). Fill `inPerM`/`outPerM` from the provider pricing page.

</details>

### 17. 🕵️ Spot the bug: after a failed image upload the next question errors with invalid messages.
<details><summary>Show answer</summary>

The failed user message stayed in history. Remove (`pop`) it when the API call fails so roles stay valid.

</details>

### 18. 🧪 Scenario: Tag 1M support tickets/day into 5 categories — which model tier?
<details><summary>Show answer</summary>

A **small/fast** model with clear labels (few-shot) and low temperature; validate on a test set. Huge volume makes cost dominant.

</details>

### 19. 🧪 Scenario: Analyse a blurry handwritten invoice and extract totals for accounting.
<details><summary>Show answer</summary>

Use a stronger vision model, ask for structured JSON, add a confidence/"unreadable" option, and verify totals (e.g. sum of lines) in code or by a human.

</details>

### 20. 🧪 Scenario: Why add `/compact` to the assistant?
<details><summary>Show answer</summary>

Replaces long history (and re-sent images) with a short summary → fewer input tokens, lower cost, stays within the window.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: Every LLM can accept audio directly.
2. Which part of a call is billed twice as history grows — input or output?
3. Name two things to log for every API call in Project 1.
4. Give one task for a small model and one for a large model.
5. Why shouldn't you hardcode prices?

<details><summary>Answers</summary>

1. False — support varies; use STT if needed.
2. Input (history is re-sent each turn).
3. Model name and input/output tokens (plus cost, latency).
4. Small: classification. Large: complex multi-step reasoning/coding.
5. Prices change; keep them in config and check the pricing page.

</details>

🔁 **Spaced repetition:** review again on **Day 5**, **Day 7** and **Day 11**. Also revisit Days 1–3 cards — Phase 2 test!
