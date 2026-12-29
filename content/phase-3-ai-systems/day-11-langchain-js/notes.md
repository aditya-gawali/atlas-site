# Day 11 — Frameworks: LangChain JS

🎯 **Goal:** Understand what AI frameworks give you, learn the LangChain JS building blocks, and rebuild your Day 8 RAG pipeline to compare both approaches.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file and both diagrams; keep [Day 8](../Day-08-RAG-Fundamentals/notes.md) open beside it |
| 💻 Code | 2 h | Run the two warm-ups, then `rag.ts`; fill in the comparison table |
| 📝 Project + revision | 1 h | Decide which parts of Project 2 deserve a framework; flashcards |

---

## 🧠 The big picture in 30 seconds

You have already built prompts, tool loops, memory and RAG by hand. A **framework** packages those repeated parts behind standard interfaces, so you can swap models or stores and write less plumbing. The price is another layer to learn and debug.

> 💡 **Analogy:** cooking from scratch versus a meal kit. The kit is faster and consistent, but you should know how to cook so you can fix it when the sauce splits.

![LangChain sits between your app and providers](images/01-framework-layers.svg)

*Figure 1 — The framework offers one interface over many providers.*

---

## 1. Why AI frameworks exist

| Problem you felt on Days 5–10 | What a framework offers |
|-------------------------------|------------------------|
| Each provider has its own message and tool format | One message and model interface |
| You rewrote the tool loop every time | Ready-made agent loop |
| Chunking, embedding, storing by hand | Splitters, vector store adapters, retrievers |
| Hard to see what happened | Tracing tools and callbacks |
| Retries, streaming, batching | Built into every component |

**When not to use one:** a single model call, a tiny script, or when you need full control of every byte sent.

**Why it matters:** choosing a framework is a trade-off, not a default.

---

## 2. LangChain JS fundamentals

The core idea is a **Runnable**: anything with `invoke` (one input), `batch` (many) and `stream` (pieces). Runnables join with `.pipe()`.

```ts
const chain = prompt.pipe(chatModel).pipe(new StringOutputParser());
await chain.invoke({ level: "beginner", topic: "tokens" });
```

| Package | Contains |
|---------|----------|
| `@langchain/core` | Base types: messages, prompts, parsers, tools, documents |
| `@langchain/google`, `@langchain/google-genai` | Google integrations |
| `@langchain/textsplitters` | Chunking |
| `@langchain/classic` | Older pieces, including `MemoryVectorStore` |
| `langchain` | `createAgent` |

**Why it matters:** once you understand `invoke` and `pipe`, every component behaves the same way.

---

## 3. Model integrations

A **model integration** is an adapter from LangChain's interface to one provider.

```ts
import { ChatGoogle } from "@langchain/google/node";
const chatModel = new ChatGoogle({ model: "gemini-3.5-flash-lite", apiKey });
```

Changing provider means changing this line (for example to `ChatOpenAI` or `ChatAnthropic`) while chains stay the same. Keep it in one file (`models.ts`).

⚠️ "Swappable" is not "identical": prompts, limits and features differ between models, so re-test after switching.

📌 We use `@langchain/google` for chat and `@langchain/google-genai` for embeddings. LangChain has said the second package will eventually be replaced, so check the docs when you upgrade.

**Why it matters:** isolating the provider protects the rest of your code.

---

## 4. Prompt templates

A **prompt template** is a prompt with named variables, kept separate from the data.

```ts
ChatPromptTemplate.fromMessages([
  ["system", "Explain for a {level}."],
  ["human", "{topic}"],
]);
```

- Missing variables raise an error instead of sending `undefined`.
- Literal braces must be doubled: `{{` and `}}`.
- A template does not stop prompt injection: user text is still untrusted.

**Why it matters:** prompts become reusable, reviewable and testable.

---

## 5. Structured outputs

```ts
const Ticket = z.object({ category: z.enum(["billing", "bug"]), urgency: z.number() });
const ticket = await chatModel.withStructuredOutput(Ticket).invoke(message);
```

One zod schema replaces the JSON Schema plus validator pair from [Day 5](../Day-05-Structured-Outputs-and-Tool-Calling/notes.md). Still handle failures: the call can throw, and valid shape does not mean correct content.

**Why it matters:** typed results make model output safe to use in code.

---

## 6. Tool calling

```ts
const orderTotal = tool(async ({ customer }) => "3298", {
  name: "order_total",
  description: "Total INR of a customer's orders.",
  schema: z.object({ customer: z.string() }),
});
const reply = await chatModel.bindTools([orderTotal]).invoke(messages); // reply.tool_calls
```

| Level | You write | Use when |
|-------|-----------|----------|
| `bindTools` + your loop | The loop, guards and logging | You need control (Day 6) |
| `createAgent` | Only tools and instructions | A standard loop is enough |

⚠️ Set a `recursionLimit`, and keep permission checks inside the tool.

**Why it matters:** the framework runs the loop, but safety is still yours.

---

## 7. A basic RAG pipeline in LangChain

![Day 8 stages mapped to LangChain parts](images/02-rag-mapping.svg)

*Figure 2 — Same pipeline, different parts.*

```mermaid
flowchart LR
  D[Documents] --> S[Splitter] --> E[Embeddings] --> V[(Vector store)]
  Q([Question]) --> V --> P[Prompt + sources] --> M[Model] --> A([Answer])
```

**Why it matters:** RAG did not change. Only the plumbing did.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| Runnable | Component with `invoke`, `batch`, `stream` |
| `pipe` | Connect output of one step to the next |
| Output parser | Converts a model message into a value |
| `Document` | Text plus metadata |
| Retriever | Component that returns documents for a query |
| `withStructuredOutput` | Return an object matching a schema |
| `bindTools` | Tell the model which tools exist |
| `createAgent` | Prebuilt tool-calling loop |

---

## ⚠️ Common mistakes & gotchas

1. **Copying old tutorials.** LangChain's APIs changed a lot; check the version.
2. **Using a framework you can't debug.** Log retrieved chunks and prompts.
3. **Assuming defaults are good** (chunk size, k, prompts).
4. **`MemoryVectorStore` in production:** it vanishes when the process exits.
5. **Re-embedding everything on every run** (cost).
6. **Mixing package versions** of `@langchain/*`, which causes odd type errors.

---

## 💻 Hands-on task

Rebuild your Day 8 RAG pipeline with LangChain and compare.

**Steps**
1. Set up from [`code/README.md`](code/README.md).
2. `npm run prompts`: watch the template, batch and stream.
3. `npm run tools`: compare the manual loop with `createAgent`.
4. `npm run rag -- "How many days of annual leave do I get?"`
5. Ask the same questions in your Day 8 project.
6. Fill in this table:

| Criterion | Day 8 (yours) | LangChain |
|-----------|---------------|-----------|
| Lines of code | | |
| Persists between runs? | Yes (SQLite) | No (memory) |
| Skips unchanged files? | Yes | No |
| Citation checking | Yes | Not in this version |
| Time to add a new provider | | |
| Ease of debugging | | |

**Stretch goals**
- ⭐ Add citation validation from Day 8 to `rag.ts`.
- ⭐ Turn retrieval into a tool and give it to `createAgent`.
- ⭐ Replace the memory store with a persistent vector store integration.

---

## 🔗 Project connection

In [Day 14](../Day-14-Knowledge-Research-Agent/notes.md) you build Project 2. Write down now which parts you would take from a framework and which you would own (for example: citations and permissions).

---

## ✅ Revision checklist

- [ ] I can give two reasons for and two against using a framework.
- [ ] I can explain Runnable and `pipe`.
- [ ] I can swap a model in one place.
- [ ] I can write a prompt template with variables.
- [ ] I can get a typed object from a model.
- [ ] I can define a tool and run the loop both ways.
- [ ] I can map each RAG stage to a LangChain component.

**🗣️ Explain it to a friend:** *"Why not just call the model API directly?"*

---

## 📚 Further reading

- LangChain JS documentation: Models, Messages, Tools, Agents.
- LangChain JS documentation: Retrieval and text splitters.
- Anthropic: *Building effective agents* (on using frameworks carefully).
