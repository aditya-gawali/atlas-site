# Day 9 — Advanced RAG

🎯 **Goal:** Make yesterday's RAG pipeline find the right text more often — better chunks, metadata filters, hybrid search, reranking and query rewriting — and measure whether each change actually helps.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file and the three diagrams; re-read [Day 8](../Day-08-RAG-Fundamentals/notes.md) if the basic pipeline is hazy |
| 💻 Code | 2 h | Run `ingest.ts` and `eval.ts`, then turn on one feature at a time in `ask.ts` |
| 📝 Project + revision | 1 h | Add filters and sources to Project 1; flashcards; explain hybrid search to a friend |

---

## 🧠 The big picture in 30 seconds

Basic RAG fails mostly in **retrieval**: the right passage is missed, buried, outdated or cut in half. Advanced RAG adds small, targeted fixes around the same LLM call. The rule for today: **measure first, then change one thing at a time.**

> 💡 **Analogy:** a good librarian first works out **what you really mean** (rewriting), goes to the **right shelf** (filters), searches by **title words and by topic** (hybrid), then **skims the finalists** and hands you the best three (reranking).

![The advanced RAG pipeline](images/01-advanced-rag-pipeline.svg)

*Figure 1 — Every step before the LLM exists to put better text in front of it.*

---

## 1. Chunk-size optimization

The best chunk size depends on **your documents and questions**, so find it by experiment.

| Content | Sensible starting point |
|---------|------------------------|
| FAQ | One question + answer per chunk |
| Policies, manuals | One section or a few paragraphs (~300–600 tokens) |
| Code | One function or class |
| Tables | Keep the header with every group of rows |
| Chat logs, transcripts | Speaker turns grouped by topic |

**How to tune**
1. Write 10–30 real questions with known answers (section 7).
2. Ingest with several sizes, for example 80, 200, 400, 1000 characters in our demo.
3. Compare **hit rate** *and* **context size** (tokens you pay for on every question).
4. Pick the **smallest size** that keeps hit rate high.

`eval.ts` runs this sweep for you.

⚠️ Our sample documents are tiny, so sizes above a section's length make no difference. Repeat the experiment on your own documents.

**Why it matters:** chunk size changes both accuracy and cost, and there is no universally right value.

---

## 2. Overlapping chunks

**Overlap** copies the end of one chunk to the start of the next.

```text
Text     : "...Report a lost laptop to the security team. The team will lock it within 1 hour..."
No overlap : [...Report a lost laptop to the security team.] [The team will lock it within 1 hour...]
Overlap    : [...Report a lost laptop to the security team.] [to the security team. The team will lock it...]
```

| Overlap | Effect |
|---------|--------|
| 0% | Cheapest; facts that straddle a boundary get split |
| 10–20% | Common default |
| 50%+ | Many near-duplicates fill the top-k and waste tokens |

**Related tricks**
- **Contextual header:** we search `Title > Section: text`, so a chunk saying "it" still carries its subject.
- **Sentence-window / parent-child:** search small pieces, send the surrounding section to the LLM.

**Why it matters:** overlap is cheap insurance against bad cut points, but it can't replace splitting on natural boundaries.

---

## 3. Metadata filtering

**Metadata** = facts *about* a chunk: department, year, product, language, author, access level. A **filter** removes chunks that can't be right **before** ranking.

```ts
store.load(embedder.name, { department: "hr", year: 2025 });
// SQL: WHERE embedder = ? AND department = ? AND year = ?
```

Our demo has a 2024 **and** a 2025 leave policy. Both look almost identical to a search engine. Only `year = 2025` reliably picks the current one.

**Where filter values come from**
- **UI choices** (a product dropdown).
- **The user's identity** (their country, team, permissions).
- **The LLM** extracting them from the question ("in 2025" → `year: 2025`). Validate them (Day 5).

⚠️ **Access control is a filter that must never be optional.** Apply it in your code from the logged-in user, not from anything the model or the user typed.

⚠️ A filter that is too strict returns nothing. Tell the user, or relax optional filters (never permission filters).

**Why it matters:** filters are the cheapest, most predictable accuracy gain when documents have versions, products or owners.

---

## 4. Semantic search vs keyword search

| | Keyword search (BM25) | Semantic search (embeddings) |
|-|----------------------|------------------------------|
| Matches | The same **words** | Similar **meaning** |
| Great at | Error codes (`NL-4012`), names, IDs, rare terms | Paraphrases ("stolen" ≈ "taken"), natural questions |
| Weak at | Synonyms and rephrasing | Exact codes and numbers, negation |
| Cost | No model needed | Embedding model and vector storage |
| Explainable | Yes: you see the matched words | Hard: just a score |

**BM25 in one paragraph:** a word counts more if it is **rare** across all chunks (IDF), counts more if it appears **often** in this chunk (with diminishing returns), and long chunks are **penalised** so they don't win just by being long.

```text
Query: "NL-4012"            -> keyword: exact hit.   semantic: may rank NL-5003 text equally high.
Query: "my laptop got taken" -> keyword: weak.        semantic: finds "lost or stolen devices".
```

> 📌 The **toy embedder** (`EMBEDDER=toy`) only sees words, so it can't show the semantic strengths. The default Gemini embeddings do.

**Why it matters:** each method fails where the other succeeds, which leads to the next section.

---

## 5. Hybrid search

**Hybrid search** runs both and **merges** the results.

The problem: BM25 scores (0 to 10+) and cosine scores (-1 to 1) are on different scales, so adding them is misleading. **Reciprocal Rank Fusion (RRF)** uses only the **positions**.

![Reciprocal Rank Fusion merges two rankings](images/02-hybrid-search-rrf.svg)

*Figure 2 — Chunks that rank well in both lists rise to the top.*

```ts
for (const list of [keywordRanking, semanticRanking])
  list.forEach((chunk, i) => chunk.score += 1 / (60 + i + 1));   // 60 is a common constant
```

**Alternative:** weighted sum of **normalised** scores (`0.7 × semantic + 0.3 × keyword`). More tunable, more fragile.

Many search engines and vector databases (for example Elasticsearch, OpenSearch, Qdrant, Weaviate) offer hybrid search built in: check their docs.

**Why it matters:** hybrid is usually a safer default than either method alone, especially for technical text full of names and codes.

---

## 6. Reranking

**Retrieve wide, then rank carefully.** The first search is fast but rough. A **reranker** reads the question and each candidate **together** and scores how well it answers.

```text
search top 10  ->  rerank  ->  keep top 3  ->  LLM
```

| Type | How | Trade-off |
|------|-----|-----------|
| **Bi-encoder** (embeddings) | Embeds question and chunk **separately** | Fast, can pre-compute |
| **Cross-encoder** reranker | Reads both **together** | More accurate, slower; only for a shortlist |
| **LLM as reranker** (ours) | Ask a small model for 0–10 scores | Easy to build; extra cost and latency |

Hosted rerankers exist (for example from Voyage AI and Cohere) and open-source cross-encoders too: check their docs.

Our `rerank()` uses a **forced tool** (Day 5) to get structured scores, ignores invented ids, and falls back to the search order if the output is malformed. It also drops scores below 3, so it can return **nothing**, and the app says "not found".

⚠️ Reranking cannot rescue a chunk that the first search never returned. Retrieve enough candidates.

**Why it matters:** it often gives a large precision gain and lets you send fewer chunks to the expensive model.

---

## 7. Retrieval evaluation

"It seems better" is not evidence. Build a small **golden set**: question, expected source, expected text.

```ts
{ q: "VPN shows error NL-4012", doc: "it-security.md", answer: "NL-4012" }
```

![Hit@1, Hit@3 and MRR on three questions](images/03-retrieval-metrics.svg)

*Figure 3 — Note where the correct chunk landed for each question, then average.*

| Metric | Question it answers |
|--------|--------------------|
| **Hit@k** (recall@k with one right chunk) | Is the right chunk in the top k? |
| **MRR** | How near the top is it? |
| **Precision@k** | What share of the top k is relevant? |
| **nDCG** | Ranking quality when several chunks have different relevance |

**Evaluate generation separately**
- **Faithfulness:** is every claim supported by the sources?
- **Answer correctness:** does it match the expected answer?
- **Abstention:** does it say "I don't know" for unanswerable questions?

**Good practice**
- Include hard cases: paraphrases, codes, outdated versions, unanswerable questions.
- Change **one thing at a time** and record the numbers.
- Seven questions is a teaching demo. With so few, one question moves a score by 0.14. Use many more before trusting a difference.

**Why it matters:** evaluation turns tuning from guesswork into engineering.

---

## 8. Query rewriting

Users write short, vague or context-dependent questions. **Rewrite** them before searching.

| Technique | Example |
|-----------|---------|
| **Standalone rewrite** (ours) | History: annual leave. "and sick days?" → "sick leave days per year policy" |
| **Expansion** | "laptop taken" → "lost or stolen laptop device report" |
| **Multi-query** | Generate 3 variants, search each, fuse with RRF |
| **Decomposition** | "Compare 2024 and 2025 leave" → two searches |
| **HyDE** | Ask the LLM for a *hypothetical answer*, embed that, search with it |

```mermaid
flowchart LR
  H[Chat history] --> W[Rewrite with a small model]
  Q[User question] --> W
  W --> S[Search]
  Q --> G[LLM answers the ORIGINAL question]
  S --> G
```

⚠️ Search with the rewritten query but **answer the user's original question**. Print the rewrite while debugging: a bad rewrite silently ruins retrieval. It adds one extra model call.

**Why it matters:** in chat apps, follow-up questions are the most common reason retrieval fails.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| Chunk size / overlap | Length of each piece / text shared with its neighbour |
| Contextual header | Title and section added to each chunk for search |
| Metadata filter | Rule that limits which chunks can be searched |
| BM25 | Classic keyword ranking function |
| Semantic search | Ranking by embedding similarity |
| Hybrid search | Keyword and semantic results combined |
| RRF | Fusion by rank: sum of 1/(60 + rank) |
| Reranker | Second, more accurate ranking of a shortlist |
| Golden set | Questions with known correct sources |
| Hit@k / MRR | Found in top k / how high it ranked |
| Query rewriting | Making the question searchable before retrieval |
| HyDE | Search using a hypothetical answer |

---

## ⚠️ Common mistakes & gotchas

1. **Adding features without an evaluation set.**
2. **Changing several things at once**, so you can't tell what helped.
3. **Adding raw BM25 and cosine scores** together.
4. **Splitting codes** like `NL-4012` into pieces in the keyword tokenizer.
5. **Letting outdated versions compete** with current ones (use `year` or `status`).
6. **Optional permission filters**, or filters taken from model output.
7. **Reranking a shortlist that is too short.**
8. **Trusting LLM scores blindly**: validate ids and ranges.
9. **Rewriting that drifts** from what the user asked.
10. **Ignoring latency and cost**: rewrite + rerank add two model calls per question.
11. **Comparing embedders without re-ingesting.**

---

## 💻 Hands-on task

Improve yesterday's pipeline: **add metadata filters**, **implement hybrid search and reranking** and **display sources alongside answers**.

**Steps**
1. Setup from [`code/README.md`](code/README.md). Read the documents in `code/docs/` and note the `department` and `year` lines.
2. `npx tsx ingest.ts` — check the table of chunks and their metadata.
3. `npx tsx eval.ts` — write down the baseline numbers for keyword, semantic and hybrid.
4. Read [`code/search.ts`](code/search.ts): find BM25 and the three lines that do RRF.
5. **Filters:** ask about annual leave with and without `--year=2025`. Which sources appear?
6. **Keyword vs hybrid:** ask `"VPN error NL-4012"` with `--mode=keyword`, `semantic`, `hybrid`.
7. **Rewrite:** ask `"and how many sick days?"` with `--rewrite --history=...`. Compare `QUERY` with `QUESTION`.
8. **Rerank:** ask `"My laptop got taken, what now?"` with and without `--rerank`. Then run `npx tsx eval.ts --rerank`.
9. Ask something unanswerable ("Is there a gym allowance?") and confirm it does not invent an answer.

**Expected shape** (numbers and scores will differ)

```text
QUESTION : How many days of annual leave do I get?
FILTER   : {"department":"hr","year":2025} (3 chunks)  MODE: hybrid

RETRIEVED:
  n  doc                    section        year
  1  leave-policy-2025.md   Annual leave   2025

ANSWER:
You get 24 days of paid annual leave per calendar year [1].

SOURCES:
  [1] cited     leave-policy-2025.md > Annual leave (hr, 2025)
```

**Stretch goals**
- ⭐ Add a **multi-query** option: three rewrites, fused with RRF.
- ⭐ Let the LLM **extract filters** from the question with a forced tool, then validate them.
- ⭐ Add 10 more golden questions, including 3 unanswerable ones, and report an **abstention rate**.
- ⭐ Add a **faithfulness check**: a second model call that verifies each cited claim.
- ⭐ Replace the LLM reranker with a hosted reranking API and compare quality, latency and cost.
- ⭐ Use SQLite **FTS5** for keyword search instead of the hand-written BM25.

---

## 🔗 Project connection (1 h block)

Upgrade the **"Ask your documents"** mode of **Project 1 — Multimodal AI Assistant**:

1. Add `--dept` / `--year` style filters (or a `/filter` command).
2. Use hybrid search by default; make reranking a setting and show its extra tokens in the cost display.
3. Print sources under every answer (file, section).
4. Keep a `golden.json` with 10 questions and run it after every retrieval change.
5. Write 3–4 lines in the project README: which improvements you kept and the numbers that justified them.

---

## ✅ Revision checklist

- [ ] I can describe how to choose a chunk size by experiment.
- [ ] I can explain what overlap protects against and what too much costs.
- [ ] I can give two examples of useful metadata filters and why access filters are special.
- [ ] I can name one query where keyword beats semantic search, and the reverse.
- [ ] I can compute an RRF score for a chunk ranked 1st and 3rd.
- [ ] I can explain bi-encoder vs cross-encoder.
- [ ] I can compute Hit@3 and MRR for three questions.
- [ ] I can list two query-rewriting techniques and one risk.

**🗣️ Explain it to a friend:** *"Your document bot keeps quoting last year's policy and can't find error codes. What would you change, and how would you prove it got better?"*

---

## 📚 Further reading

- Robertson & Zaragoza, *The Probabilistic Relevance Framework: BM25 and Beyond*.
- Cormack, Clarke & Buettcher, *Reciprocal Rank Fusion outperforms Condorcet and individual rank learning methods*.
- Anthropic engineering — *Introducing Contextual Retrieval*.
- Gao et al., *Precise Zero-Shot Dense Retrieval without Relevance Labels* (HyDE).
- Sentence-Transformers documentation — cross-encoders and reranking.
- SQLite documentation — FTS5 full-text search.
- Ragas documentation — RAG evaluation metrics.
