# Day 7 — Hands-on code

## Setup

```bash
npm init -y
npm pkg set type=module   # the scripts use ES modules (top-level await)
npm i @anthropic-ai/sdk better-sqlite3 tsx
npm i -D @types/better-sqlite3
# PowerShell:  $env:ANTHROPIC_API_KEY = "sk-ant-..."
```

- Node 20+ recommended. `better-sqlite3` ships prebuilt binaries for common platforms; if the install tries to compile and fails (Windows without build tools), see the stretch goal about `node:sqlite` or use WSL/Docker.
- **Optional real embeddings:** Anthropic has no embedding model, so the code uses a free offline **toy embedder** by default. For true semantic search set a [Voyage AI](https://www.voyageai.com) key: `$env:VOYAGE_API_KEY = "..."` (model names change: check their docs; override with `VOYAGE_MODEL`).

## Files

| File | Purpose | Command |
|------|---------|---------|
| `embeddings.ts` | `Embedder` interface, toy embedder, Voyage embedder, `cosine()` | (imported) |
| `memory-store.ts` | SQLite store: facts + vectors, ranked search, dedupe, chat log | (imported) |
| `agent.ts` | `chat()`: retrieve memories → prompt → Claude (+ `save_memory`/`search_memory` tools) → log turn | (imported) |
| `00-embedding-demo.ts` | Prints a similarity matrix so you can *see* embeddings | `npx tsx 00-embedding-demo.ts` |
| `chat.ts` | Interactive chat that persists to `memory.db` | `npx tsx chat.ts` |

## The test that proves it works

1. Run `npx tsx chat.ts` and say: *"Hi, I'm Aditya. I'm learning AI engineering and I prefer TypeScript code examples."* Watch for `[tool save_memory]` lines. Type `/memories` to see the rows. `/quit`.
2. Start it again (a brand-new process, nothing in RAM) and ask: *"What do you know about me?"* and *"Show me a code example of a loop."* It should recall your name and use TypeScript.
3. Try `/forget 1`, then ask again.

## What to watch

- `[retrieved N memories] #1(0.41)` = the ids and cosine similarities pulled in *before* Claude answers.
- With the toy embedder, a question must **share words** with a memory to retrieve it. Try asking *"what do you know about me?"*: depending on wording the search may return nothing, and the agent can use the `search_memory` tool itself. That is the limit of lexical matching and the reason real embeddings exist.
- `memory.db` is created next to where you run the command. Delete it to start fresh. Never commit it: it holds personal data.

> Model ids and SDK details change: check the provider docs if a call fails.
