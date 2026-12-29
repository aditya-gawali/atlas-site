# Day 13 — Hands-on code (streaming chat with the Vercel AI SDK)

```bash
npm install
cp .env.example .env      # then put your GEMINI_API_KEY in .env
npm run dev               # open http://localhost:3000
```

Node 22+. Next.js reads `.env` by itself.

| File | Side | Purpose |
|------|------|---------|
| `app/page.tsx` | Client | `useChat`, renders message parts |
| `app/api/chat/route.ts` | Server | `streamText` with tools, streams the reply |
| `app/api/summary/route.ts` | Server | Structured generation |
| `lib/ai.ts`, `lib/tools.ts` | Server | Model and document search tool |

The search tool reads `../../Day-08-RAG-Fundamentals/code/docs` (override with `DOCS_DIR`).

This app has no login or rate limit: run it locally, don't deploy it as is.
