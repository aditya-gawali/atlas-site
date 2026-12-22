# Day 1 — Hands-on code

## Setup

```powershell
cd "Phase-2-AI-Primitives/Day-01-LLM-Fundamentals/code"
npm install
Copy-Item .env.example .env   # then put your GEMINI_API_KEY in .env (never commit it)
```

## Run

| File | What it teaches | Command |
|------|-----------------|---------|
| `01-hello.ts` | First API call, inspect the full response + token usage | `npm run hello` |
| `02-temperature.ts` | Same prompt at different temperatures, repeated runs | `npm run temperature` |
| `03-count-tokens.ts` | Count tokens BEFORE sending, see how text length maps to tokens | `npm run count-tokens` |

> Model ids and supported parameters change: check the Gemini API docs if a call fails.
