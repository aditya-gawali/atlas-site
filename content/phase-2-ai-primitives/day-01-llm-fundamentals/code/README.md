# Day 1 — Hands-on code

## Setup

```powershell
cd "Phase-2-AI-Primitives/Day-01-LLM-Fundamentals/code"
npm init -y
npm i @anthropic-ai/sdk tsx
$env:ANTHROPIC_API_KEY = "your-key-here"   # never commit this
```

## Run

| File | What it teaches | Command |
|------|-----------------|---------|
| `01-hello.ts` | First API call, inspect the full response + token usage | `npx tsx 01-hello.ts` |
| `02-temperature.ts` | Same prompt at different temperatures, repeated runs | `npx tsx 02-temperature.ts` |
| `03-count-tokens.ts` | Count tokens BEFORE sending, see how text length maps to tokens | `npx tsx 03-count-tokens.ts` |

> If the API rejects a sampling parameter for a particular model, check the provider docs — supported parameters can differ between models.
