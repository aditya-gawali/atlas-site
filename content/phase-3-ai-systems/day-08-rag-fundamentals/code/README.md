# Day 8 — Hands-on code

Pipeline: **Documents → Chunks → Embeddings → Vector DB → Retrieval → LLM**

## Setup

```bash
npm init -y
npm pkg set type=module   # the scripts use ES modules (top-level await)
npm i @anthropic-ai/sdk better-sqlite3 tsx
npm i -D @types/better-sqlite3
# PowerShell:  $env:ANTHROPIC_API_KEY = "sk-ant-..."
```

Same packages as Day 7. Optional real embeddings: set `VOYAGE_API_KEY` (check Voyage's docs for model names; override with `VOYAGE_MODEL`). Without it the offline **toy embedder** is used, which matches shared words rather than meaning.

## Files

| File | Pipeline stage | Command |
|------|----------------|---------|
| `docs/*.md` | **Documents**: three fictional Nimbus Labs policies (the model cannot know them) | — |
| `chunker.ts` | **Chunks**: paragraph/sentence-aware splitting with overlap | (imported) |
| `embeddings.ts` | **Embeddings**: toy or Voyage, plus `cosine()` | (imported) |
| `vector-store.ts` | **Vector DB**: SQLite table of chunks + vectors + source | (imported) |
| `ingest.ts` | Runs load → chunk → embed → store (skips unchanged files) | `npx tsx ingest.ts` |
| `ask.ts` | **Retrieval → LLM**: search, numbered sources, answer with citations | `npx tsx ask.ts "your question"` |

## Run it

```bash
npx tsx ingest.ts
npx tsx ask.ts "How many days of annual leave do I get, and how many can I carry over?"
npx tsx ask.ts "What is the hotel limit in metro cities?"
npx tsx ask.ts "Can I work from Japan for a month?"
npx tsx ask.ts "Who is the CEO of Nimbus Labs?"        # not in the docs: it should say it doesn't know
```

Expected facts: 24 days with 8 carried over; 8,000 INR per night; more than 14 days abroad needs HR and Legal approval; the CEO question has no answer in the documents.

## What to watch

- `RETRIEVED` lists chunk ids and similarity scores *before* the LLM is called. If the right chunk is missing here, no prompt can fix it: tune chunking, `TOP_K`, `MIN_SIM` or the embedder.
- `SOURCES CITED` maps each `[n]` in the answer back to a file and chunk, and warns about citations that don't exist.
- Edit a document and re-run `ingest.ts`: only the changed file is re-embedded. `rag.db` is a cache; delete it to start over. Don't commit it.
- Environment knobs: `TOP_K`, `MIN_SIM`, `MODEL`, `RAG_DB`.

> Model ids and SDK details change: check the provider docs if a call fails.
