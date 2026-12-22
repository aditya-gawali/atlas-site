# Day 2 — Hands-on code

These examples use the Google Gen AI SDK and load `GEMINI_API_KEY` from `.env`
with `dotenv`.

Install the project dependencies:

```sh
npm install
```

Create a `.env` file in this folder:

```dotenv
GEMINI_API_KEY=your-google-ai-studio-api-key
```

Do not commit `.env`; keep the API key private.

| File | Purpose | Command |
|------|---------|---------|
| `01-five-prompts.ts` | Run 5 prompt styles on the SAME task and print outputs + token usage | `npm run prompts` |
| `02-prompt-template.ts` | Reusable, typed prompt template (`renderPrompt`) + demo call | `npm run template` |

After running, score each output in the table inside `../notes.md` (accuracy, format, completeness, tokens).
