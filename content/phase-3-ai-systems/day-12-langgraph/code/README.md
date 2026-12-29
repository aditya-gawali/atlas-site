# Day 12 — Hands-on code (LangGraph research workflow)

```bash
npm install
cp .env.example .env      # then put your GEMINI_API_KEY in .env
npm start -- "What are the rules for working from abroad and travel expenses?"
npm start -- "hello"      # takes the quick route
```

| File | Purpose |
|------|---------|
| `llm.ts` | Model and keyword search over the Day 8 documents |
| `nodes.ts` | Graph state and the node functions |
| `research.ts` | Edges, routing, loops, checkpointer and the approval prompt |

At the approval prompt, type `approve` to write `report.md`, or describe a change to get a new draft (up to 3 drafts).

`MemorySaver` keeps checkpoints in memory only, so closing the program loses a paused run.
