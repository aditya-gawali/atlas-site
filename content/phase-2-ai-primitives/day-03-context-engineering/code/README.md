# Day 3 — Hands-on code

Same setup as Day 1 (`@anthropic-ai/sdk`, `tsx`, `ANTHROPIC_API_KEY`).

| File | Purpose | Command |
|------|---------|---------|
| `history-manager.ts` | `HistoryManager` class: history + rolling summary + token-limit handling | (imported) |
| `01-demo.ts` | Chat demo with a tiny token budget so summarization triggers quickly | `npx tsx 01-demo.ts` |

Watch the console: it prints the estimated token usage per turn and says when old turns are summarized. Then increase `maxInputTokens` and compare.

> `estimateTokens` is a rough `chars / 4` guess. For exact counts use `client.messages.countTokens` (see Day 1).
