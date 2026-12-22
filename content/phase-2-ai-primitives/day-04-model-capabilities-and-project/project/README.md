# Project 1 — Multimodal AI Assistant (starter)

A small TypeScript CLI that covers every Phase 2 requirement.

| Requirement | Where |
|-------------|-------|
| Answer normal text questions | `Assistant.ask()` |
| Analyze uploaded images | `/image <path> <question>` → `Assistant.ask(text, imagePath)` |
| Summarize long conversations | `/summarize` (and `/compact` to replace history with the summary) |
| Maintain conversation history | `history` array inside `Assistant` |
| Switch between LLM models | `/model fast\|balanced\|smart` (registry in `models.ts`) |
| Display token usage + estimated cost | printed after every answer; `/usage` for totals |

## Setup

```powershell
cd "Phase-2-AI-Primitives/Day-04-Model-Capabilities-and-Project/project"
npm install
Copy-Item .env.example .env   # then put your GEMINI_API_KEY in .env
npm start
```

## ⚠️ Before you trust the cost numbers

Open `src/models.ts` and fill `inPerM` / `outPerM` (USD per **1 million** tokens) from your provider's pricing page. They are `0` on purpose — prices change, so they are not hardcoded here. While they are 0, cost displays as `n/a`.

## Try it

```
> What is a token?
> /model smart
> /image ./photo.png What is in this picture?
> /summarize
> /usage
```

## Your upgrade tasks (the real learning)

1. Swap the simple history trimming for your **Day 3 `HistoryManager`** (rolling summary + budget).
2. Add a **second provider** (OpenAI/Anthropic) behind the same `models.ts` interface.
3. Stream the answer token by token.
4. Save/load conversations as JSON.
5. Add a tiny web UI (Express + HTML or Next.js) after the CLI works.

## Notes

- Images are re-sent with every later turn while they stay in history, which costs input tokens. Use `/compact` or `/reset` to drop them.
- Supported image types here: png, jpg/jpeg, webp.
