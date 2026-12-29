# Day 11 — Hands-on code (LangChain JS)

## Setup

```bash
npm install
cp .env.example .env      # then put your GEMINI_API_KEY in .env
```

Node 22+.

## Files

| File | Shows | Command |
|------|-------|---------|
| `models.ts` | Model integration: chat model + embeddings in one place | (imported) |
| `01-prompt-chain.ts` | Prompt template, `.pipe()`, invoke / batch / stream | `npm run prompts` |
| `02-structured-tools.ts` | `withStructuredOutput`, `tool()`, manual loop, `createAgent` | `npm run tools` |
| `rag.ts` | Day 8's RAG rebuilt with LangChain | `npm run rag -- "your question"` |

`rag.ts` reads the documents from `../../Day-08-RAG-Fundamentals/code/docs` (override with `DOCS_DIR`).

> LangChain moves quickly. If an import fails, check the current LangChain JS docs for the package and class names.
