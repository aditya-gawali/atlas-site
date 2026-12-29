# Day 15 — Hands-on code (guardrails)

```bash
npm install
npm test                        # offline attack tests, no key needed
cp .env.example .env            # then put your GEMINI_API_KEY in .env
npm run test:live               # attacks against the real model (small cost)
npm run ask -- "What is the hotel limit?" viewer
```

| File | Purpose |
|------|---------|
| `guardrails.ts` | Input checks, untrusted-data wrapper, output checks |
| `redact.ts` | Logger that removes secrets and personal data |
| `tools.ts` | Tools and the role → tool allowlist (with a poisoned demo document) |
| `moderation.ts` | Optional content classifier that fails closed (stretch goal) |
| `secureAsk.ts` | The full secured pipeline |
| `attacks.ts` | Adversarial test runner |
| `model.ts` | Model setup |

## Apply it to your Project 2 app

Copy `guardrails.ts` and `redact.ts` into `project/lib/`, then work through these in `app/api/chat/route.ts`.

1. **Validate the request.** `messages` and `id` come from the browser, so anyone can forge them.

```ts
const Body = z.object({ id: z.string().uuid(), messages: z.array(z.any()).min(1).max(100) }); // adjust id format to yours
const body = Body.safeParse(await req.json().catch(() => null));
if (!body.success) return new Response("Bad request", { status: 400 });
// then: await validateUIMessages({ messages: body.data.messages, tools })  (import from "ai", wrap in try/catch)
const last = body.data.messages.at(-1);
if (last.role === "user") {
  const text = last.parts.filter((p: any) => p.type === "text").map((p: any) => p.text).join(" ");
  const check = checkInput(text);
  if (!check.ok) return new Response(check.reason, { status: 400 });
}
```

The stronger fix is to load history from your database and accept only the newest message from the client.

2. **Restrict tools.** Pass `activeTools: ["searchDocuments", "research", "listDocuments"]` to `streamText` for users who may not write or delete. Decide the role on the server from the login (Day 20), never from the request body.
3. **Wrap retrieved text.** In `lib/agent.ts`, return passages to the model marked as untrusted. The research sub-agent needs the same rule.
4. **Check output.** Your app streams, so you cannot check the whole answer before the user sees it. Either use `generateText`, check, then send (safest), or keep streaming, render as plain text (your `Chat.tsx` already does), and check in `onEnd` before saving.
5. **Logs and errors.** Replace `console.error(error)` with `log("chat_error", { error })`, and in `app/api/documents/route.ts` return a generic message instead of `(e as Error).message`.
6. **Memory.** `rememberFact` text goes into the system instructions of every later chat. Reject it when `looksLikeInjection(fact)` is true, or require approval for it.
