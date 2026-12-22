# Day 1 — LLM Fundamentals

🎯 **Goal:** Understand what an LLM really is, how text becomes numbers and back, what the knobs (temperature, top-p, max tokens) do, and make your first API call from TypeScript.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file top to bottom; watch one "Transformer explained" video; try an online tokenizer |
| 💻 Code | 2 h | Run `code/01`, `02`, `03` and do the hands-on task below |
| 📝 Project + revision | 1 h | Start Project 1 repo, log token usage; flashcards; rewrite notes in your own words |

---

## 🧠 The big picture in 30 seconds

An LLM is a **very advanced autocomplete**. It reads your text (as numbers called *tokens*), and predicts the **single most plausible next token**. It then adds that token to the text and predicts again — over and over — until the answer is finished.

> 💡 **Analogy:** your phone keyboard suggests the next word. An LLM does the same, but trained on a huge part of the internet and books, with billions of "dials" (parameters), so its suggestions can form essays, code and reasoning.

![Pipeline from text to next token](images/01-text-to-next-token.svg)

*Figure 1 — The full loop: text → tokens → IDs → embeddings → transformer → probabilities → pick one → repeat.*

---

## 1. What is a Large Language Model?

- **Model** = a giant mathematical function with **billions of numbers (parameters / weights)**.
- **Large** = many parameters + trained on a massive amount of text.
- **Language** = it works on text (and today often images/audio too — see Day 4).
- It is trained by showing text with the next word hidden and nudging weights until predictions improve (**pre-training**). Then it is refined to follow instructions and be helpful/safe (**fine-tuning / RLHF-style alignment**).

```mermaid
flowchart LR
  A[Huge text data] --> B[Pre-training<br/>predict next token]
  B --> C[Base model<br/>knows language + facts]
  C --> D[Instruction tuning<br/>+ human feedback]
  D --> E[Chat model<br/>what you call via API]
```

**Why it matters:** the model does **not look things up** — it generates from patterns in its weights. This explains both its power and its *hallucinations* (confident wrong answers).

---

## 2. Transformer architecture (high level)

The **Transformer** (2017 paper *"Attention Is All You Need"*) is the design behind almost every modern LLM.

Key idea: **self-attention** — when processing a token, the model can look at *every earlier token* and decide how relevant each is.

> Example: *"The trophy didn't fit in the suitcase because **it** was too big."*
> To understand "**it**", attention links it strongly to "trophy".

![Transformer high level](images/03-transformer-high-level.svg)

*Figure 2 — Tokens → embeddings → N repeated blocks (attention + feed-forward) → probabilities.*

| Part | Plain-English job |
|------|-------------------|
| Embedding layer | Turn each token ID into a meaning vector |
| Position info | Tell the model the word order |
| Self-attention | Let each token gather info from other tokens |
| Feed-forward | Process what was gathered |
| Stack of N blocks | Deeper = more abstract understanding |
| Output layer | Score every possible next token |

📌 Most chat LLMs (GPT, Claude, Llama…) are **decoder-only** transformers: they only look **backwards** at previous tokens, which is why they generate left to right.

---

## 3. Tokens and tokenization

A **token** is a chunk of text the model reads — not exactly a word, not exactly a letter.

```
"Unbelievable!"  →  ["Un", "believ", "able", "!"]   (4 tokens)
"Hello world"    →  ["Hello", " world"]               (2 tokens)
```

**Rules of thumb (English):**
- 1 token ≈ **4 characters** ≈ **¾ of a word**
- 100 tokens ≈ 75 words
- A page of text ≈ 500–700 tokens

**Why not whole words?** There are too many words and spellings. Sub-word pieces (via algorithms like **BPE – Byte Pair Encoding**) let the model build any word from a fixed vocabulary (~50k–200k pieces).

⚠️ **Gotchas**
- Non-English text, code, emojis and long numbers use **more tokens**.
- A leading space matters: `"hello"` and `" hello"` can be different tokens.
- **You pay for tokens** (input + output) and limits are measured in tokens, not words.
- Different model families use **different tokenizers** → the same text gives different counts.

🔧 Try it: run `code/03-count-tokens.ts`, and an online tokenizer (OpenAI Tokenizer / Anthropic token counting API).

---

## 4. Embeddings

An **embedding** is a list of numbers (a **vector**) that represents the *meaning* of a token or text. Similar meanings → vectors that are **close together**.

```
"king"  → [0.21, -0.40, 0.88, …]
"queen" → [0.19, -0.38, 0.90, …]   ← close to king
"pizza" → [-0.70, 0.12, 0.05, …]   ← far away
```

```mermaid
flowchart LR
  T["token ID 1917"] --> E["Embedding table<br/>(lookup)"] --> V["vector of ~1000s numbers"]
```

- Inside every LLM, token IDs are first converted to embeddings.
- Separately, **embedding models** (API endpoints) turn whole sentences into vectors so you can do **semantic search** and **RAG** (coming in later phases).
- Closeness is measured with **cosine similarity** (1 = same direction/meaning, 0 = unrelated).

💡 Embeddings are why "car" and "automobile" are treated as related even though the letters differ.

---

## 5. Next-token prediction (the heart of it all)

1. Model gets tokens: `The cat sat on the`
2. It outputs a **score for every token in its vocabulary** (converted to probabilities by *softmax*).
3. One token is **sampled** (e.g. `mat` 55 %, `sofa` 25 %, `roof` 12 %…).
4. The chosen token is appended; go to step 1.

This is called **autoregressive generation**.

**Consequences you must remember**
- The model has no "answer in mind" — it commits one token at a time.
- It optimises for **plausible**, not **true** → hallucinations.
- Output length costs time: more tokens = slower and pricier (streaming helps UX).
- The same prompt can give different answers because of *sampling* (next section).

---

## 6. Temperature, top-p and max tokens

![Sampling effects](images/02-sampling-temperature-top-p.svg)

*Figure 3 — Same model, same prompt; the settings only change how the next token is picked.*

| Setting | What it does | Typical use |
|---------|--------------|-------------|
| **temperature** (0 → ~1+) | Sharpens or flattens probabilities. Low = predictable, high = diverse | 0–0.3 facts, extraction, code · 0.7–1 brainstorming, creative writing |
| **top-p** (nucleus, 0–1) | Only consider the smallest set of tokens whose probabilities add up to *p* | 0.9–1.0 default; lower = safer |
| **top-k** | Only consider the *k* most likely tokens (not on every API) | Rarely tuned |
| **max tokens** | **Hard limit on output length**. Cuts off mid-sentence if hit (Gemini: `finishReason: MAX_TOKENS`) | Set to what you need to control cost/latency |
| **stop sequences** | Strings that end generation | Structured outputs |

💡 **Tip:** tune **one** of temperature or top-p, not both (many providers recommend this). Temperature 0 is *nearly* deterministic, not guaranteed identical.

⚠️ `max_tokens` doesn't make the model write *shorter, complete* answers — it just chops. Ask for brevity in the prompt too.

---

## 7. Context windows and token limits

The **context window** is the maximum number of tokens the model can handle **in one request — input AND output together**.

```
Context window = system prompt + chat history + your question + documents + the model's answer
```

```
|<------------------- context window (e.g. 200,000 tokens) ------------------->|
[ system ][ history ........ ][ new question ][ attached docs ][ ANSWER (output) ]
```

- Exceed it → API error, or old content must be dropped.
- Bigger window ≠ always better: cost and latency grow, and models can miss details buried in the middle (**"lost in the middle"**).
- The model is **stateless**: it remembers nothing between calls — *you* resend the history every time. (Day 3 digs into this.)

---

## 8. Model differences: GPT, Claude, Gemini and open source

> ⚠️ Model lineups, prices and limits change quickly. Use this as a *mental map*, then **check each provider's docs**.

| Family | Maker | Access | Often known for |
|--------|-------|--------|-----------------|
| **GPT** | OpenAI | API / ChatGPT | Broad ecosystem, tool use, strong all-rounder |
| **Claude** | Anthropic | API / Claude apps | Long context, careful instruction following, strong coding & writing |
| **Gemini** | Google | API / Vertex AI | Natively multimodal, very long context, Google integration |
| **Open source** (Llama, Mistral, Qwen, DeepSeek…) | Meta, Mistral, Alibaba, DeepSeek… | Download weights; self-host or via hosts | Privacy, customisation, no per-token vendor fee (you pay for hardware) |

**Each family ships tiers** — usually small/fast/cheap, medium/balanced, large/smartest (e.g. Claude Haiku / Sonnet / Opus). Day 4 covers choosing between them.

| Closed API models | Open-weights models |
|-------------------|---------------------|
| Easiest to start, top quality | Full control + data stays with you |
| Pay per token | Pay for GPU/infrastructure |
| Vendor can change/retire models | You control versions |

---

## 📋 Cheat sheet

| Term | One-line meaning |
|------|------------------|
| LLM | Giant next-token predictor trained on lots of text |
| Transformer | Architecture using self-attention |
| Token | Sub-word chunk (~4 chars) |
| Embedding | Meaning as a vector |
| Autoregressive | Generate one token, feed back, repeat |
| Temperature | Randomness dial |
| Top-p | Keep only top probability mass |
| max_tokens | Output length cap |
| Context window | Max input+output tokens per request |
| Stateless | Model forgets between calls |
| Hallucination | Plausible but false output |

## ⚠️ Common mistakes

1. Thinking the model "knows facts" like a database — it predicts text.
2. Counting words instead of tokens when budgeting.
3. Setting `max_tokens` too low and getting truncated answers.
4. Expecting identical outputs at temperature > 0.
5. Hardcoding API keys in code (use environment variables).
6. Forgetting that input **and** output both count toward limits and cost.

---

## 💻 Hands-on task (2 h)

Files in [`code/`](code/README.md).

1. **Setup** — `npm install`, put `GEMINI_API_KEY` in `.env`.
2. **First call** — run `01-hello.ts`. Read the **raw JSON** carefully: `candidates`, `finishReason`, `usageMetadata`.
3. **Truncation test** — set `maxOutputTokens: 20`; confirm `finishReason` becomes `MAX_TOKENS`.
4. **Temperature experiment** — run `02-temperature.ts`. Write down: which temperature gave identical answers? For which kind of prompt would you want that?
5. **Different prompts** — try 3 prompt types (fact, creative, code) at temp 0 and 1. Note differences.
6. **Token inspection** — run `03-count-tokens.ts`; fill this table in your notebook:

| Text | Chars | Tokens | Chars/Token |
|------|-------|--------|-------------|
| English sentence | | | |
| Code | | | |
| Hindi/other language | | | |

**Stretch goals**
- Add streaming (`ai.models.generateContentStream`) and print tokens as they arrive.
- Create a `callLLM(prompt, {temperature, maxTokens})` helper that returns `{text, inputTokens, outputTokens}` — you will reuse it in Project 1.

## 🔗 Project 1 connection (1 h)

- Create the Project 1 repo (`multimodal-assistant/`) with `npm init`, TypeScript, `.env` (+ `.gitignore`).
- Move your `callLLM` helper into `src/llm.ts`.
- Log `usage.input_tokens` / `usage.output_tokens` for every call — Day 4 turns this into the **token + cost display**.

## ✅ Revision checklist

- [ ] I can explain *next-token prediction* in two sentences.
- [ ] I can say why 1,000 words ≠ 1,000 tokens.
- [ ] I can explain what attention does with an example.
- [ ] I know what temperature 0 vs 1 does and when to use each.
- [ ] I know input + output share the context window.
- [ ] I can name 3 differences between closed and open-weights models.

🗣️ **Explain-to-a-friend prompt:** *"How does ChatGPT write a sentence if it only predicts one word at a time?"*

## 📚 Further reading

- Paper: *Attention Is All You Need* (Vaswani et al., 2017)
- Jay Alammar — *The Illustrated Transformer* (blog)
- 3Blue1Brown — neural networks / transformers video series
- Official API docs of Anthropic, OpenAI and Google Gemini (tokens, sampling parameters)

➡️ Next: [Day 2 — Prompt Engineering](../Day-02-Prompt-Engineering/notes.md) · Flashcards: [flashcards.md](flashcards.md)
