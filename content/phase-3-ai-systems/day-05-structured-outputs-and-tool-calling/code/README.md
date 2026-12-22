# Day 5 — Hands-on code

## Setup

```bash
npm install
cp .env.example .env      # then put your GEMINI_API_KEY in .env (never commit it)
```

Node 18+ (Node 20+ recommended: `fetch` is built in). Never hardcode the key.

## Files

| File | Purpose | Command |
|------|---------|---------|
| `tools.ts` | Tool registry: JSON Schema + zod validator + implementation for `get_weather`, `calculator`, `query_orders`; plus `executeTool()` that never throws | (imported) |
| `01-structured-output.ts` | Get a JSON-shaped answer with `responseJsonSchema`, validate with zod, retry once | `npx tsx 01-structured-output.ts` |
| `02-assistant.ts` | The full tool-calling loop (the hands-on task) | `npx tsx 02-assistant.ts` |

Ask your own question: `npx tsx 02-assistant.ts "Which pending orders are over 5000 rupees?"`

## What to watch in the console

- A `->` line means the model asked for a tool (`functionCalls`); a turn with no function call is the final answer.
- Each `->` line shows the tool name, the arguments the model chose, and the result.
- Try `"What is 10 / 0?"` and `"Weather in Atlantis"` to see errors flow back to the model.

## Notes

- Weather uses the free Open-Meteo API (no key). If it is blocked on your network, swap in any public API you like.
- The "database" is an in-memory array so there is nothing to install. See the stretch goals in the notes to use SQLite.
- Model ids and SDK details change: check the provider docs if a call fails.
