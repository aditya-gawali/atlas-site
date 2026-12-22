# Day 3 — Hands-on code

The demo uses the Google Gen AI SDK and the Gemini API.

1. Install Node.js 22.18 or later and run `npm install`.
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` to a key from [Google AI Studio](https://aistudio.google.com/apikey). Keep this key private.
3. Run `npm run demo`. Use `npm run build` to type-check and compile the project to `dist`.

| File | Purpose |
|------|---------|
| `history-manager.ts` | History, rolling summary, and token-limit handling |
| `01-demo.ts` | Chat demo with a tiny token budget to trigger summarization |

Watch the console for estimated and actual token usage and summarization. Then increase `maxInputTokens` and compare.

`estimateTokens` is a rough `chars / 4` guess, not an exact token count. The budget excludes output tokens and is not guaranteed if the newest message alone exceeds it.
