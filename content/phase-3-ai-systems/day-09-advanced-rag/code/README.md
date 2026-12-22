# Day 9 — Hands-on code

Yesterday's pipeline, improved: **rewrite → metadata filter → hybrid search → rerank → answer + sources**, plus an evaluation script.

## Setup

```bash
npm init -y
npm pkg set type=module   # the scripts use ES modules (top-level await)
npm i @anthropic-ai/sdk better-sqlite3 tsx
npm i -D @types/better-sqlite3
# PowerShell:  $env:ANTHROPIC_API_KEY = "sk-ant-..."
```

Same packages as Day 8. Optional: `VOYAGE_API_KEY` for real semantic embeddings. Without it the offline toy embedder (shared words only) is used.

## Files

| File | Purpose |
|------|---------|
| `docs/*.md` | Four fictional policies with `department` and `year` metadata (two years of leave policy on purpose) |
| `chunker.ts` | Heading-aware chunks, overlap, contextual header, `loadItems()` |
| `store.ts` | SQLite with metadata columns; filters in parameterized SQL |
| `search.ts` | BM25 keyword, cosine semantic, hybrid with RRF |
| `llm-steps.ts` | Query rewriting and LLM reranking (Haiku) |
| `ingest.ts` | Build `rag.db` (`CHUNK_SIZE`, `CHUNK_OVERLAP`) |
| `ask.ts` | The full query pipeline with sources |
| `eval.ts` | Hit@1, Hit@3, MRR by search mode and chunk size |

## Run it

```bash
npx tsx ingest.ts
npx tsx eval.ts
npx tsx ask.ts "How many days of annual leave do I get?"
npx tsx ask.ts "How many days of annual leave do I get?" --dept=hr --year=2025
npx tsx ask.ts "VPN error NL-4012" --mode=keyword
npx tsx ask.ts "and how many sick days?" --rewrite --history="How many days of annual leave do I get?" --year=2025
npx tsx ask.ts "My laptop got taken, what now?" --rerank
```

## What to watch

- Without `--year`, both the 2024 and 2025 leave policies can be retrieved. The filter removes the outdated one *before* ranking.
- `QUERY` shows what was actually searched after `--rewrite`.
- The `RETRIEVED` table shows keyword and semantic scores side by side.
- `SOURCES` lists every retrieved chunk and whether the answer cited it.
- `eval.ts` numbers depend on the embedder and on these tiny documents. Treat them as a method, not a benchmark.

> `rag.db` is a cache: delete it freely and don't commit it. Model ids change: check the provider docs if a call fails.
