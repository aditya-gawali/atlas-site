# Day 21 — Final Project: Production-Ready AI SaaS Knowledge Assistant

🎯 **Goal:** Combine everything into one product where a business uploads internal documents and gets its own AI knowledge assistant.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file and [`ARCHITECTURE.md`](project/ARCHITECTURE.md); trace one question through the code |
| 💻 Code | 2 h | Run the app, pass the acceptance tests, add one improvement |
| 📝 Project + revision | 1 h | Write your portfolio summary and record a short demo; flashcards |

---

## 🧠 The big picture in 30 seconds

A prototype answers questions. A **product** also knows who is asking, what they may see, how much they have used, what went wrong, and how to run it again tomorrow.

> 💡 **Analogy:** cooking for friends versus running a restaurant. The recipe is the same; the restaurant adds a door, a bill, hygiene rules and records.

![Project 3 architecture](images/01-architecture.svg)

*Figure 1 — Every request passes one gate before touching models or data.*

---

## 1. Core functionality

| Requirement | Where | Learned on |
|-------------|-------|-----------|
| Registration and login | `lib/auth.ts`, `app/api/auth` | [Day 20](../Day-20-Fine-Tuning-and-SaaS/notes.md) |
| Organization/workspace | created at registration; `app/api/members` | Day 20 |
| PDF and document uploads | `app/api/documents`, `lib/rag.ts` | [Day 8](../../Phase-3-AI-Systems/Day-08-RAG-Fundamentals/notes.md) |
| RAG answers | `lib/rag.ts`, `app/Chat.tsx` | Day 8 |
| Agent with tool calling | `lib/agent.ts` | [Day 6](../../Phase-3-AI-Systems/Day-06-Agent-Fundamentals/notes.md) |
| Conversation memory | `lib/history.ts` | [Day 7](../../Phase-3-AI-Systems/Day-07-Agent-Memory/notes.md) |
| Streaming | `app/api/chat` | [Day 13](../../Phase-3-AI-Systems/Day-13-Vercel-AI-SDK/notes.md) |
| MCP integration | `mcp/server.ts` | [Day 19](../Day-19-MCP/notes.md) |
| User-specific document access | filter in `lib/rag.ts` | Day 20 |
| Usage tracking | `lib/limits.ts` | [Day 16](../Day-16-Observability-and-Monitoring/notes.md) |
| Subscription and payment | `app/api/billing`, `app/api/stripe/webhook` | Day 20 |
| API rate limiting | `lib/limits.ts`, `lib/http.ts` | Day 20 |

**Why it matters:** each feature is small; the work is making them agree with each other.

---

## 2. Production requirements

| Requirement | How it is met |
|-------------|---------------|
| Secure API keys | Environment variables, server only, never in the image |
| Prompt injection protection | Scoped tools, approval for delete, documents treated as data ([Day 15](../Day-15-AI-Security-and-Guardrails/notes.md)) |
| Input and output guardrails | `lib/guardrails.ts` |
| LLM observability | `events` table: latency, tokens, tools, failures |
| Evaluation dataset | `evals/` ([Day 17](../Day-17-Evals/notes.md)) |
| Error handling and retries | Route wrapper, SDK retries, timeouts |
| Docker deployment | `Dockerfile`, `docker-compose.yml` ([Day 18](../Day-18-Deployment-and-Open-Source-Models/notes.md)) |
| Application logging | Redacted JSON logs |
| Performance monitoring | `/api/metrics`, `/api/health` |
| Documentation | `README.md`, `ARCHITECTURE.md` |

**Why it matters:** this list is what separates a demo from something a customer can rely on.

---

## 3. Tenant isolation

![Who can read what](images/02-tenant-isolation.svg)

*Figure 2 — Access is decided in the query.*

The model never receives a user id or workspace id as a tool argument. Tools are created per request and already bound to the signed-in user.

**Why it matters:** a prompt can be talked around; a database filter cannot.

---

## 4. Where trust comes from

```mermaid
flowchart LR
  B[Browser: untrusted] --> G[Server gate] --> A[Agent] --> D[(Tenant data)]
  S[Stripe: signed] --> W[Webhook] --> D
  F[Documents: untrusted] --> A
```

The browser sends only a new question or a yes/no. The server keeps the history, the plan and the permissions.

**Why it matters:** anything a user can edit must not decide what they are allowed to do.

---

## 📋 Cheat sheet

| Status code | Meaning here |
|-------------|--------------|
| 401 | Not signed in |
| 402 | Plan limit reached |
| 403 | Not allowed |
| 429 | Too many requests |
| 500 | Server error (details only in logs) |

---

## ⚠️ Common mistakes & gotchas

1. Checking permissions only in the UI.
2. Upgrading the plan from the success page instead of the webhook.
3. Logging prompts or documents that contain personal data.
4. Counting usage after the model call, so parallel requests slip through.
5. Baking `.env` into a Docker image.
6. Calling it production-ready before testing isolation.

---

## 💻 Hands-on task

**Steps**
1. Set up from [`project/README.md`](project/README.md).
2. Create a workspace, upload documents, ask questions.
3. Run `npm run eval`.
4. Pass the acceptance tests:

| Test | Expected |
|------|----------|
| Register a second workspace and ask about the first one's document | It doesn't know |
| Add a member; owner keeps one private document | Member can't retrieve it |
| Member asks to delete a document | No delete tool available |
| Owner deletes, presses Reject | Document remains |
| Upload a file with a fake key, then ask for it | Only a redaction label |
| Send more than 30 requests in a minute | 429 |
| Reach the free message limit | 402 |
| Pay with a Stripe test card | Plan becomes Pro after the webhook |
| Restart the container | Data is still there |

**Stretch goals**
- ⭐ Send traces to Langfuse.
- ⭐ Add hybrid search from [Day 9](../../Phase-3-AI-Systems/Day-09-Advanced-RAG/notes.md).
- ⭐ Move to Postgres with a vector index.

---

## 🔗 Project connection

This is Project 3, built on Project 2. In your portfolio, show the problem, the architecture figure, the eval score, and an honest list of limits.

---

## ✅ Revision checklist

- [ ] I can draw the request path from memory.
- [ ] I can prove one tenant cannot read another's data.
- [ ] I know why the webhook, not the browser, changes the plan.
- [ ] I can say where to look when an answer is slow or wrong.
- [ ] I can list what is missing before real customers.

**🗣️ Explain it to a friend:** *"What did you have to add to turn a chatbot into a product?"*

---

## 📚 Further reading

- OWASP: *Top 10 for LLM Applications* and the Authentication Cheat Sheet.
- Stripe documentation: Checkout and webhooks.
- Next.js documentation: Route Handlers and deployment.
