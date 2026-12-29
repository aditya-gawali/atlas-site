# Project 2 — AI Knowledge Base + Research Agent

Upload documents, ask questions, get cited answers, run research, and approve deletions.

## Run

```bash
npm install
cp .env.example .env      # then put your GEMINI_API_KEY in .env
npm run dev               # open http://localhost:3000
```

Node 22+.

## Where each requirement lives

| Requirement | File |
|-------------|------|
| PDF and text ingestion, chunking | `lib/rag.ts`, `app/api/documents/route.ts` |
| Embeddings | `lib/ai.ts` |
| Vector database, semantic search | `lib/db.ts`, `lib/rag.ts` |
| RAG answers with citations | `lib/agent.ts`, `app/Chat.tsx` |
| Conversation memory | `lib/db.ts` (saved chats and remembered facts) |
| Tool calling, research agent | `lib/agent.ts` |
| Streaming | `app/api/chat/route.ts` |
| Human approval | `toolApproval` in the chat route, buttons in `app/Chat.tsx` |

## Try it

1. Upload the files from `../../Day-08-RAG-Fundamentals/code/docs`.
2. "How many days of annual leave do I get?"
3. "Research how travel, leave and remote work rules affect a month working abroad."
4. "Remember that I work in Pune."
5. "Delete the expense policy" and try **Reject**, then **Approve**.

## Limits (learning app, run locally)

- No login, rate limits or per-user separation. Anyone who can reach it can read everything.
- The browser sends the chat history, so a tampered client could forge it. A real product keeps the history and approvals on the server.
- Scanned PDFs have no text layer and need OCR.
- Search compares every chunk: use a vector index for large collections.
- `knowledge.db` holds your documents and chats. Don't commit it.
