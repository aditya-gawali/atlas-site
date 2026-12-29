# Day 13 — Vercel AI SDK

🎯 **Goal:** Build a streaming chat interface and know what belongs on the server and what belongs in the browser.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file and both diagrams |
| 💻 Code | 2 h | Run the Next.js app; trace one message end to end |
| 📝 Project + revision | 1 h | Plan the Project 2 screens; flashcards |

---

## 🧠 The big picture in 30 seconds

The **AI SDK** gives you one TypeScript interface for models on the server, and React hooks that display a streamed conversation in the browser.

> 💡 **Analogy:** a restaurant. The kitchen (server) holds the recipes and keys; the dining area (browser) shows dishes as they arrive.

---

## 1. Architecture

| Layer | Package | Job |
|-------|---------|-----|
| Core | `ai` | `generateText`, `streamText`, tools, structured output |
| Providers | `@ai-sdk/google` and others | Adapters to model APIs |
| UI | `@ai-sdk/react` | `useChat` and friends |

![Client and server responsibilities](images/01-architecture.svg)

*Figure 1 — The key and the tools stay on the server.*

**Why it matters:** clear layers let you change model or UI independently.

---

## 2. Streaming responses

Instead of waiting for the whole answer, the server sends pieces as they are generated.

```ts
const result = streamText({ model, messages });
return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
```

Total time is similar, but the first words appear much sooner. Offer a **Stop** button and show errors: a stream can fail halfway.

**Why it matters:** perceived speed decides whether people keep using a chat.

---

## 3. UI message handling

| Type | Used for |
|------|----------|
| `UIMessage` | What the screen and storage use; contains `parts` |
| Model message | What the provider receives |

```ts
messages: await convertToModelMessages(messages)
```

![A UI message made of parts](images/02-message-parts.svg)

*Figure 2 — Text and tool activity are separate parts.*

**Why it matters:** parts let you show tool progress, sources and approvals.

---

## 4. Tool calling

```ts
searchDocs: tool({
  description: "Search company policy documents.",
  inputSchema: z.object({ query: z.string() }),
  execute: async ({ query }) => search(query),
})
```

`stopWhen: isStepCount(5)` lets the model call a tool, read the result and then answer. Without enough steps you may get a tool call and no text. The client sees a part named `tool-searchDocs`.

**Why it matters:** this is how the chat reaches your RAG backend.

---

## 5. Structured generation

```ts
const { output } = await generateText({
  model, prompt,
  output: Output.object({ schema: z.object({ title: z.string() }) }),
});
```

Use it for data your code reads (summaries, forms, classifications).

**Why it matters:** typed objects beat parsing prose.

---

## 6. A conversational UI

`useChat` manages the list, the request and the stream.

```ts
const { messages, sendMessage, status, stop } = useChat({ transport: new DefaultChatTransport({ api: "/api/chat" }) });
```

A good chat shows: who spoke, progress, a stop button, errors, and an empty-input guard.

**Why it matters:** trust comes from the user seeing what is happening.

---

## 7. Server vs client responsibilities

| Server | Client |
|--------|--------|
| API keys | Display and input |
| Model calls and tools | Loading and error states |
| Authorization and validation | Asking the user to confirm |
| Rate limits, logging, storage | Never trusted for security |

⚠️ The browser sends the message history, and a user can edit it. In a real product, check identity and permissions on the server and keep the authoritative history there.

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Route
  participant M as Model
  B->>S: messages
  S->>M: stream request
  M-->>S: tool call
  S->>S: run tool
  M-->>S: tokens
  S-->>B: UI message stream
```

**Why it matters:** putting a secret or a rule in client code exposes it.

---

## 📋 Cheat sheet

| API | Purpose |
|-----|---------|
| `streamText` | Stream a reply |
| `generateText` + `Output.object` | Typed result |
| `tool` / `inputSchema` | Define a tool |
| `isStepCount(n)` | Step limit |
| `convertToModelMessages` | UI to model format |
| `useChat` / `sendMessage` | Chat state and sending |
| `message.parts` | What to render |

---

## ⚠️ Common mistakes & gotchas

1. Following AI SDK 4 or 5 tutorials: several names changed in version 7.
2. Putting the API key in client code or a `NEXT_PUBLIC_` variable.
3. Forgetting `await` on `convertToModelMessages`.
4. No step limit above one, so there is no final answer after a tool.
5. Rendering only text and hiding tool activity.
6. Deploying with no authentication or rate limit.

---

## 💻 Hands-on task

Build a streaming chat interface and connect it to your RAG backend.

**Steps**
1. Set up from [`code/README.md`](code/README.md).
2. `npm run dev` and ask *"How many days of annual leave do I get?"*
3. In the browser network tab, watch the stream of `/api/chat`.
4. Trace the message through `page.tsx`, `route.ts` and `tools.ts`.
5. Press **Summarise chat**.

**Expected:** "Searching the documents..." appears, then the answer streams and names the policy file.

**Stretch goals**
- ⭐ Show the retrieved files under the answer.
- ⭐ Replace keyword search with Day 9 hybrid search.
- ⭐ Point a tool at your Day 12 LangGraph workflow.

---

## 🔗 Project connection

This app is the base of [Project 2](../Day-14-Knowledge-Research-Agent/notes.md). Project 1 could use the same UI.

---

## ✅ Revision checklist

- [ ] I can name the three layers.
- [ ] I can explain why streaming helps.
- [ ] I know the difference between UI and model messages.
- [ ] I can render a tool part.
- [ ] I can list five server responsibilities.

**🗣️ Explain it to a friend:** *"Why can't the web page just call the AI directly?"*

---

## 📚 Further reading

- AI SDK documentation: Core, UI, and the version 7 migration guide.
- Next.js documentation: Route Handlers.
