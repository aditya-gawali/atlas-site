# Day 4 — Model Capabilities + Phase Project (Project 1)

🎯 **Goal:** Understand what text, vision, audio and multimodal models can do, how to choose between models on quality / latency / cost — then **build Project 1: the Multimodal AI Assistant**.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file; open 2–3 provider model pages and compare |
| 💻 Code | 2 h | Run the starter in [`project/`](project/README.md), add image analysis + model switching |
| 📝 Project + revision | 1 h | Finish usage/cost display, write README, test checklist, flashcards |

---

## 🧠 The big picture in 30 seconds

Modern models don't only read text — many can also **see images** and **hear/speak audio**. Different models trade off **quality, speed and price**. A good engineer picks the **cheapest model that does the job well** and switches up only when needed.

> 💡 **Analogy:** vehicles. A bicycle (small model) is perfect for a short trip; a truck (large model) for heavy loads. Using a truck to buy milk wastes money.

---

## 1. Text models

- Input text → output text. The foundation (Days 1–3 apply fully).
- Good at: Q&A, summarizing, rewriting, translation, classification, extraction, coding, reasoning.
- Variants: **chat/instruct** models (what you call by API), **reasoning models** (think longer before answering), **embedding models** (vectors for search).

## 2. Vision models

Models that accept **images** (photos, screenshots, charts, scanned docs, handwriting) along with text.

**What you can do:** describe a photo · read text in an image (OCR-like) · explain a chart · compare two screenshots · UI/bug analysis · identify objects.

**How it works (idea):** the image is cut into patches → turned into **tokens** → placed in the same context as your text. So **images cost tokens too** (bigger image = more tokens; for Claude roughly `width × height / 750` — check docs; resizing large images saves money).

```ts
content: [
  { type: "image", source: { type: "base64", media_type: "image/png", data: base64 } },
  { type: "text",  text: "What does this chart show?" },
]
```

⚠️ Limits: can misread small text, count objects wrongly, and hallucinate details. Ask specific questions; for critical data verify. Don't use for identifying real people. Put the image **before** the question.

## 3. Audio input and output

Two common architectures:

```mermaid
flowchart LR
  subgraph Pipeline[Pipeline approach - works with any LLM]
    A[Speech] --> B[Speech-to-text<br/>e.g. Whisper] --> C[LLM text] --> D[Text-to-speech] --> E[Spoken reply]
  end
  subgraph Native[Native audio models]
    F[Speech in] --> G[Audio-capable model] --> H[Speech out]
  end
```

| Approach | Pros | Cons |
|----------|------|------|
| **Pipeline** (STT → LLM → TTS) | Use any LLM, easy to debug, cheap | Higher latency, loses tone/emotion |
| **Native audio** | Low latency, understands tone, interruptions | Fewer models, pricier |

📌 Audio support **differs a lot by provider** — some models accept audio directly, others require a speech-to-text step. Check the model docs before designing.

## 4. Multimodal capabilities

![Multimodal inputs and outputs](images/01-multimodal-inputs-outputs.svg)

*Figure 1 — Different inputs are converted to tokens and processed by one model.*

| Capability | Example |
|-----------|---------|
| Text + image → text | "What's wrong in this UI screenshot?" |
| Image + image → text | "What changed between these two photos?" |
| Document (PDF/scan) → text | Extract invoice fields |
| Audio → text | Meeting transcript + summary |
| Text → audio | Voice assistant replies |
| Text → image | Needs a separate image-generation model |

**Product tip:** combine them — photo of a receipt → extract JSON → summarize in chat.

## 5. Comparing quality, latency and cost

| Dimension | What it means | How to measure |
|-----------|---------------|----------------|
| **Quality** | Accuracy, reasoning, format-following | Your own test set (10–20 real inputs), scored |
| **Latency** | Time to first token + total time | Timers in code; streaming improves *perceived* speed |
| **Cost** | Price per million input + output tokens | `tokens × price` |

**Cost formula**

```
cost = (input_tokens / 1,000,000) × input_price + (output_tokens / 1,000,000) × output_price
```

*Illustrative example only (not real prices):* input $3 / 1M, output $15 / 1M. A call with 2,000 in + 500 out →
`2000/1e6×3 = $0.006` + `500/1e6×15 = $0.0075` = **$0.0135**. At 100,000 calls/month ≈ **$1,350**. Switching to a model 5× cheaper saves ~$1,080/month — *if quality holds.*

Notes: **output tokens usually cost more than input tokens**; vision adds image tokens; always read the **current** pricing page.

## 6. Smaller vs larger models

![Small vs large](images/02-small-vs-large-models.svg)

*Figure 2 — The general pattern across model tiers (actual numbers vary by provider).*

| Use a **smaller/faster** model for | Use a **larger** model for |
|------------------------------------|----------------------------|
| Classification, routing, tagging | Hard reasoning, multi-step planning |
| Extraction with clear schema | Complex code generation/refactoring |
| Summaries, simple chat | Ambiguous or high-stakes tasks |
| High volume / real-time UX | Quality matters more than cost |

**Smart patterns**
1. **Start small, test, upgrade** only if it fails your tests.
2. **Router:** small model decides; escalate hard queries to a large model.
3. **Cheap for housekeeping** (summaries, titles), big model for the final answer.
4. **Cache** repeated prefixes; keep prompts short.

```mermaid
flowchart TD
  Q[User request] --> R{Easy?}
  R -- yes --> S[Small model<br/>fast + cheap]
  R -- no --> L[Large model<br/>smart + costly]
  S --> A[Answer]
  L --> A
```

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| Vision model | Accepts images as input |
| Multimodal | Handles more than one data type |
| STT / TTS | Speech-to-text / text-to-speech |
| Latency | Waiting time (first token & total) |
| Input vs output price | Charged separately, output usually higher |
| Router | Picks model per request |
| Model tier | Small / medium / large of one family |

## ⚠️ Common mistakes

1. Always using the biggest model "to be safe".
2. Forgetting that images and long histories add input tokens.
3. Comparing models on 1 prompt instead of a test set.
4. Ignoring latency (a 10 s reply kills chat UX).
5. Hardcoding prices in code — they change.
6. Trusting vision output for exact numbers/small text without checks.

---

# 🚀 Project 1 — Multimodal AI Assistant

**Deliverable:** an assistant that…

- [ ] Answers normal **text** questions
- [ ] **Analyzes uploaded images**
- [ ] **Summarizes** long conversations
- [ ] Maintains **conversation history**
- [ ] **Switches** between different LLM models
- [ ] Shows **token usage and estimated cost**

![Project architecture](images/03-project-architecture.svg)

*Figure 3 — CLI → assistant core (history, prompts, images, switcher) → LLM, with a usage/cost tracker.*

## Build plan (use today's 2 h code + 1 h project blocks)

| Step | Task | Time | Uses |
|------|------|------|------|
| 1 | Run starter (`npm install`, `npm start`), ask a text question | 15 min | Day 1 |
| 2 | Fill prices in `src/models.ts`, confirm cost line works | 15 min | Day 4 |
| 3 | `/image` command: test on a photo, a chart and a screenshot | 30 min | Day 4 |
| 4 | `/model` switch: ask the **same** question with fast vs smart; compare answer, latency, cost | 30 min | Day 4 |
| 5 | `/summarize` and `/compact`: chat 10+ turns, then summarize | 30 min | Day 3 |
| 6 | Replace simple history with your **`HistoryManager`** from Day 3 | 30 min | Day 3 |
| 7 | Move prompts to `prompts.ts` using your Day 2 template | 20 min | Day 2 |
| 8 | README + comparison table + demo screenshots | 30 min | all |

## Test checklist

| Test | Expected |
|------|----------|
| "What is 2+2?" on `fast` | Correct, tiny token count |
| Ask follow-up "and times 3?" | Uses history (answers 12) |
| `/image chart.png What is the trend?` | Describes the chart |
| `/model smart` then repeat question | Different cost line |
| 12-turn chat → `/summarize` | Summary has key facts |
| `/usage` | Totals match sum of per-call lines |
| Invalid image path | Friendly error, history not corrupted |

## Model comparison table (fill in)

| Task | Model | Quality (1–5) | Latency (s) | Tokens in/out | Cost |
|------|-------|---------------|-------------|---------------|------|
| Simple Q&A | fast | | | | |
| Simple Q&A | smart | | | | |
| Image analysis | fast | | | | |
| Image analysis | smart | | | | |
| Summarize 12 turns | fast | | | | |

**Conclusion to write:** *"For ___ tasks I use ___ because ___."*

## Stretch goals

- Streaming output · save/load chat JSON · web UI · second provider · automatic router (small model decides) · audio input via speech-to-text.

## ✅ Phase 2 Definition of Done

- [ ] All 6 requirements work.
- [ ] You can explain tokens, temperature, context window, prompt roles, summarization and cost to someone else.
- [ ] README explains setup, commands and design decisions.
- [ ] You compared at least two models with real numbers.

## ✅ Revision checklist (today)

- [ ] I can list what vision and audio models can do.
- [ ] I can calculate API cost from token counts.
- [ ] I can decide small vs large model for 3 sample tasks.
- [ ] I know the STT→LLM→TTS pipeline vs native audio.

🗣️ **Explain-to-a-friend prompt:** *"Why shouldn't I use the most powerful AI model for everything?"*

## 📚 Further reading

- Provider docs: *Vision / image input*, *Audio*, *Model comparison*, *Pricing* (Anthropic, OpenAI, Google)
- Provider docs: token counting for images

⬅️ [Day 3](../Day-03-Context-Engineering/notes.md) · ➡️ Phase 3 · Flashcards: [flashcards.md](flashcards.md)
