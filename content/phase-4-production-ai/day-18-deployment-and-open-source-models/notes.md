# Day 18 — Deployment and Open-Source Models

🎯 **Goal:** Run an open model on your own machine, connect it to your app, and package the app with Docker.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file. Start the model download first: it takes a while |
| 💻 Code | 2 h | Ollama, `ask`, `compare`, connect the app |
| 📝 Project + revision | 1 h | Containerize the Day 14 project; flashcards |

---

## 🧠 The big picture in 30 seconds

So far your app called someone else's model. Today you also run one yourself, learn what hardware it needs, and put the app in a **container** so it runs the same everywhere.

> 💡 **Analogy:** a hosted model is eating at a restaurant; self-hosting is owning the kitchen. A container is a lunch box: everything packed, opens the same anywhere.

---

## 1. Hosted vs self-hosted models

A **hosted** model runs on a provider's servers and you call an API. **Self-hosted** means you run the model on hardware you control.

![Hosted compared with self-hosted](images/01-hosted-vs-self-hosted.svg)

*Figure 1 — The trade you are making.*

| Question | Hosted | Self-hosted |
|----------|--------|-------------|
| Cost shape | Per token | Hardware, paid even when idle |
| Setup | Minutes | Real operations work |
| Data | Sent to the provider | Stays in your infrastructure |
| Scaling | Provider's job | Your job |
| Model version | Can be changed or retired | Yours until you change it |

Start hosted. Self-host for strict data rules, offline use, or steady high volume where you have **calculated** the saving.

**Why it matters:** "free model" does not mean free to run.

---

## 2. Open-source model ecosystems

**Open-weight** means you can download the trained numbers. It does not always mean **open source**: training data and code are often private, and licences can restrict use.

| Family (examples) | From |
|-------------------|------|
| Llama | Meta |
| Qwen | Alibaba |
| Gemma | Google |
| Mistral | Mistral AI |
| gpt-oss | OpenAI |

A model name usually tells you:

```text
qwen3.5 : 4b - q4_K_M
family    size  quantization
```

**Base** models continue text. **Instruct** (chat) models follow requests: pick these for apps.

**Why it matters:** read the licence before you ship. New versions appear constantly, so re-check what is current.

---

## 3. Hugging Face

**Hugging Face Hub** is the main public library of models and datasets. Each model has a **model card**: purpose, licence, limits and files.

| Thing | What it is |
|-------|------------|
| Hub | Repositories of models and datasets |
| `safetensors` | Common safe weight format |
| GGUF | Single-file format used by llama.cpp and Ollama |
| Transformers | Python library to run and train models |
| Transformers.js | Runs smaller models in JavaScript |

Ollama can run a GGUF model straight from the Hub:

```bash
ollama run hf.co/{username}/{repository}:{quantization}
```

⚠️ Anyone can upload. Prefer known publishers, prefer `safetensors` or GGUF over pickle files, and never enable "trust remote code" without reading that code.

**Why it matters:** it is where you compare and download open models.

---

## 4. Model inference

**Inference** is using a trained model to produce output (training is what created it).

1. Text is split into **tokens**.
2. The model reads the prompt (**prefill**).
3. It produces one token, appends it and repeats (**decoding**).

| Measure | Meaning |
|---------|---------|
| Time to first token | Wait before text appears |
| Tokens per second | Writing speed |
| Throughput | Tokens per second across all users |

The **KV cache** stores work already done on earlier tokens so they are not recomputed. It uses memory for every token in the context.

**Why it matters:** long prompts delay the first word; long answers take longer overall.

---

## 5. Quantization

**Quantization** stores the weights with fewer bits, for example 4 instead of 16.

![Memory at different bit sizes](images/02-quantization-memory.svg)

*Figure 2 — Same model, three precisions.*

| Label | Roughly | Trade-off |
|-------|---------|-----------|
| FP16 / BF16 | 16 bits | Full quality, largest |
| Q8 | 8 bits | Very close to full |
| Q4 (`q4_K_M`) | 4 bits plus a little | Common default, small loss |
| Q2-Q3 | 2-3 bits | Often noticeably worse |

It is like saving a photo at lower quality: much smaller, usually fine, sometimes not.

**Why it matters:** it decides whether a model fits on your laptop. Judge the quality with your [Day 17 evals](../Day-17-Evals/notes.md), not by feel.

---

## 6. GPU and memory requirements

A **GPU** does many calculations at once. Its own memory is **VRAM**. Apple Silicon shares one memory between CPU and GPU.

**Rough estimate:** memory ≈ parameters × bits ÷ 8, **plus** KV cache, **plus** overhead.

8B model at 4-bit: 8 × 4 ÷ 8 = **4 GB** of weights before the rest. `npm run memory -- 8 4 8192` shows the rest.

| If the model... | Result |
|-----------------|--------|
| Fits in VRAM | Fast |
| Partly fits | Split across CPU and GPU: much slower |
| Runs on CPU only | Works for small models, slow |
| Does not fit in RAM + VRAM | Fails to load or swaps badly |

Real downloads can be larger than the formula (mixed precision, vision parts). For example, the Ollama library listed `qwen3.5:4b` at about 3.3-4.0 GB when this was written.

**Why it matters:** context length and number of users cost memory too, not just model size.

---

## 7. Ollama

**Ollama** downloads and serves open models with one command.

```bash
ollama pull qwen3.5:4b   # download
ollama run qwen3.5:4b    # chat in the terminal
ollama list              # downloaded models
ollama ps                # loaded models: GPU or CPU, context size
ollama stop qwen3.5:4b   # free the memory
```

It serves an OpenAI-compatible API at `http://localhost:11434/v1`, so the AI SDK can talk to it:

```ts
const ollama = createOpenAICompatible({ name: "ollama", baseURL: "http://localhost:11434/v1" });
await generateText({ model: ollama("qwen3.5:4b"), prompt: "Hi" });
```

⚠️ The default context length depends on your VRAM and is only **4k tokens under 24 GiB**. RAG prompts can exceed it and get cut. Start the server with `OLLAMA_CONTEXT_LENGTH=16384` (or use the app's setting) and check `ollama ps`.

⚠️ Ollama has no built-in login. Do not expose port 11434 to a network you do not trust.

**Why it matters:** the fastest way to try open models.

---

## 8. vLLM at a high level

**vLLM** is an inference server built to serve **many users at once** on GPUs.

- **Continuous batching:** new requests join the running batch instead of waiting.
- **PagedAttention:** manages KV cache memory in pages, wasting less.
- **OpenAI-compatible API**, default port 8000.

```bash
vllm serve Qwen/Qwen3-0.6B
```

| | Ollama | vLLM |
|--|--------|------|
| Best for | Laptop, development | Production, concurrency |
| Setup | Very easy | Linux and GPU knowledge |
| Typical models | GGUF | Hugging Face `safetensors` |

You do not need to install it today. Because both speak the same API, your app changes only its base URL and model name.

**Why it matters:** what is fine for one user can collapse with fifty.

---

## 9. Docker-based deployment

| Term | Meaning |
|------|---------|
| **Image** | Frozen package: OS files, Node, your app |
| **Container** | A running image |
| **Dockerfile** | Recipe for the image |
| **Volume** | Data that survives the container |
| **Compose** | Runs several containers from one file |

![Compose stack with app, Ollama and volumes](images/03-compose-stack.svg)

*Figure 3 — What `docker compose up` creates.*

Our [`Dockerfile`](code/day14-changes/Dockerfile) uses **multi-stage builds**: install, build, then copy only Next.js's `standalone` output into a clean final image that runs as a non-root user.

```mermaid
flowchart LR
  A[deps: npm ci] --> B[build: next build] --> C[run: node server.js]
```

⚠️ Inside a container, `localhost` means that container. Reach Ollama by its service name `ollama`.

**Why it matters:** "works on my machine" becomes "works the same everywhere". SQLite in one volume suits one app container; several copies need a server database.

---

## 10. Environment configuration

Keep settings **outside the code and the image**, so one image runs in development and production.

| Kind | Examples | Where |
|------|----------|-------|
| Secret | `GEMINI_API_KEY` | `.env` locally, secret manager on servers |
| Setting | `LLM_PROVIDER`, `OLLAMA_MODEL`, `DB_PATH` | Environment variables |
| Template | `.env.example` with placeholders | In git |

Rules:

1. `.env` is listed in both `.gitignore` and `.dockerignore`.
2. No `ENV`, `ARG` or `COPY` of secrets in the Dockerfile: image layers keep history.
3. Never prefix a secret with `NEXT_PUBLIC_`: it is sent to the browser.
4. Fail at start-up with a clear message if a required value is missing.
5. A leaked key must be **revoked**, not just deleted from the file.

**Why it matters:** leaked keys are among the most common and expensive mistakes.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| Open-weight | Weights can be downloaded |
| Inference | Running the model |
| Quantization | Fewer bits per weight |
| VRAM | GPU memory |
| KV cache | Memory for tokens already processed |
| GGUF | Model file format for Ollama |
| Ollama / vLLM | Local runner / high-throughput server |
| Image / container / volume | Package / running copy / kept data |

---

## ⚠️ Common mistakes & gotchas

1. Choosing a model that only just fits, leaving no room for context.
2. Ignoring the small default context and blaming the model.
3. Switching embedding models without re-indexing.
4. Thinking local chat keeps data local while embeddings still use an API.
5. Baking `.env` into an image.
6. Using `localhost` between containers.
7. Publishing Ollama or an app with no login to the internet.
8. `docker compose down -v` deleting your data.

---

## 💻 Hands-on task

Full commands are in [`code/README.md`](code/README.md).

1. **Run a model:** install Ollama, `ollama pull qwen3.5:4b`, then `npm run ask` in [`code/`](code/ask.ts). Note tokens per second and check `ollama ps`.
2. **Connect the app:** use [`code/day14-changes/ai.ts`](code/day14-changes/ai.ts) and `LLM_PROVIDER=ollama`.
3. **Compare:** `npm run compare`, then mark each answer in `comparison.md`.
4. **Containerize:** copy the four Docker files into the project and `docker compose up --build`.
5. **Verify:** the app opens, data survives a restart, and no `.env` is in the image.

**Expected shape**

```text
time to first token: ... s
output tokens: ..., about ... tokens/s
```

**Stretch goals**
- ⭐ Run the Day 17 eval set against the local model (add it as a candidate in `run.ts`).
- ⭐ Compare two quantizations of one model.
- ⭐ Deploy the image to a host, **after** adding login ([Day 20](../Day-20-Fine-Tuning-and-SaaS/notes.md)).

---

## 🔗 Project connection

The [Day 21 final project](../Day-21-Production-AI-SaaS/notes.md) asks for Docker deployment and secure key management. Today's files are the starting point. The provider switch builds on the `lib/ai.ts` layer from [Day 14](../../Phase-3-AI-Systems/Day-14-Knowledge-Research-Agent/notes.md).

---

## ✅ Revision checklist

- [ ] I can give two reasons for each of hosted and self-hosted.
- [ ] I can estimate the memory for a 7B model at 4-bit.
- [ ] I know what the KV cache is.
- [ ] I can say when I would use vLLM instead of Ollama.
- [ ] I know the difference between an image, a container and a volume.
- [ ] I can prove my image contains no API key.

**🗣️ Explain it to a friend:** *"Why can my laptop run some AI models and not others?"*

---

## 📚 Further reading

- Ollama documentation: OpenAI compatibility, context length, Docker.
- Hugging Face Hub documentation.
- vLLM documentation; Kwon et al., *Efficient Memory Management for Large Language Model Serving with PagedAttention*.
- Docker documentation: multi-stage builds, Compose.
- Next.js documentation: `output: "standalone"`.
