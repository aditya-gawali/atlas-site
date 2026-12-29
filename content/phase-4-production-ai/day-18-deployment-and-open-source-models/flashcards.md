# 🃏 Day 18 Flashcards — Deployment and Open-Source Models

**How to use:** cover the answer, say it aloud, then reveal.

### 1. Hosted vs self-hosted?
<details><summary>Show answer</summary>

Hosted: a provider runs the model and you call an API. Self-hosted: you run it on hardware you control.

</details>

### 2. Open-weight vs open source?
<details><summary>Show answer</summary>

Open-weight gives you the trained weights. Training data and code may be private and the licence may restrict use.

</details>

### 3. What is a model card?
<details><summary>Show answer</summary>

The model's description page: purpose, licence, limits and files.

</details>

### 4. What is inference?
<details><summary>Show answer</summary>

Running a trained model to produce output.

</details>

### 5. What does the KV cache do?
<details><summary>Show answer</summary>

Stores work on earlier tokens so it is not repeated. It grows with context length and users.

</details>

### 6. What is quantization?
<details><summary>Show answer</summary>

Storing weights with fewer bits to save memory, at some cost in quality.

</details>

### 7. Weight memory of a 7B model at 4-bit?
<details><summary>Show answer</summary>

7 × 4 ÷ 8 = 3.5 GB, plus cache and overhead.

</details>

### 8. What happens when a model only partly fits in VRAM?
<details><summary>Show answer</summary>

Part runs on the CPU and it gets much slower. `ollama ps` shows the split.

</details>

### 9. Which API does Ollama offer your app?
<details><summary>Show answer</summary>

An OpenAI-compatible one at `http://localhost:11434/v1` (and its own native API).

</details>

### 10. When would you choose vLLM?
<details><summary>Show answer</summary>

Serving many concurrent users on GPUs.

</details>

### 11. What is continuous batching?
<details><summary>Show answer</summary>

New requests join the running batch, keeping the GPU busy.

</details>

### 12. Image vs container vs volume?
<details><summary>Show answer</summary>

Image: the package. Container: a running copy. Volume: data that outlives containers.

</details>

### 13. Why a multi-stage build?
<details><summary>Show answer</summary>

The final image holds only what is needed to run: smaller, with no build tools.

</details>

### 14. Spot the bug: the app container calls `http://localhost:11434` and fails.
<details><summary>Show answer</summary>

`localhost` is the app container itself. Use `http://ollama:11434/v1`.

</details>

### 15. Spot the bug: the Dockerfile has `ENV GEMINI_API_KEY=...`.
<details><summary>Show answer</summary>

The key is stored in the image. Pass it at run time, and revoke the exposed key.

</details>

### 16. Spot the bug: after switching to local embeddings, search returns nonsense.
<details><summary>Show answer</summary>

Old vectors came from another model. Use a new database and re-upload the documents.

</details>

### 17. Scenario: long documents get ignored by a local model. First check?
<details><summary>Show answer</summary>

The context length in `ollama ps`. The default can be only 4k tokens.

</details>

### 18. Scenario: company data must not leave your network. Is a local chat model enough?
<details><summary>Show answer</summary>

No. Embeddings, logging and tracing services must also be local.

</details>

### 19. Scenario: 200 requests a day. Buy a GPU server?
<details><summary>Show answer</summary>

Probably not. Compare the monthly API cost with hardware and operating time first.

</details>

---

## 🧩 Mini quiz (answers at bottom)

1. True/False: a 4-bit model is always as good as the 16-bit one.
2. Which command lists loaded models?
3. Default port of vLLM?
4. Which two files should list `.env`?
5. What does `docker compose down -v` remove besides containers?

<details><summary>Answers</summary>

1. False.
2. `ollama ps`.
3. 8000.
4. `.gitignore` and `.dockerignore`.
5. The volumes, so your data.

</details>

🔁 **Spaced repetition:** review again on **Day 19**, **Day 21** and **Day 25**.
