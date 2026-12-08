# Day 3 — Context Engineering

🎯 **Goal:** Learn to decide *what goes into the model's context window, in what order, and how much* — and build a conversation-history manager with summarization and token-limit handling.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file; revisit Day 1 "context window" section |
| 💻 Code | 2 h | Study + run `code/history-manager.ts` and `01-demo.ts`; extend it |
| 📝 Project + revision | 1 h | Plug `HistoryManager` into Project 1; flashcards; write the "context strategy" paragraph |

---

## 🧠 The big picture in 30 seconds

The model has **no memory**. Every request it sees *only* what you put in the context window. **Context engineering** = curating that window: the right instructions, the right history, the right facts — and nothing extra.

> 💡 **Analogy:** the context window is a **desk**. Small desk, so you keep only the papers you need right now. Older papers get filed as a short note (summary) and a library (long-term storage) holds the rest.

> *Prompt engineering* = how you word one request. *Context engineering* = everything the model sees: system prompt + history + retrieved data + tools + your question.

---

## 1. Context windows in depth

Recap from Day 1: the **context window** is the maximum tokens the model can process per request — **input + output together**.

![Token budget](images/01-token-budget.svg)

*Figure 1 — A window is a budget: system, summary, history, documents, question and room reserved for the answer.*

**Facts worth knowing**
- Windows range from thousands to **hundreds of thousands (and sometimes millions)** of tokens depending on model — *check provider docs*.
- Cost and latency grow with the amount of input you send on **every** call.
- Quality is **not uniform**: models can miss details placed in the middle of long input ("lost in the middle"). Put key instructions at the **start** and the **question/critical facts near the end**.
- Output tokens are reserved from the same window — never fill it entirely with input.

---

## 2. Context management

Decide, for each request, what to include:

| Context item | Include when… | Typical size |
|--------------|---------------|--------------|
| System prompt | Always | small, stable |
| User profile / preferences | Relevant to task | tiny |
| Conversation summary | Older turns exist | ~100–300 tokens |
| Recent turns (verbatim) | Always (last N) | medium |
| Retrieved docs (RAG) | Question needs facts | variable — most expensive |
| Tool results | Tools were called | variable |
| New question | Always | small |

**Principles:** *relevant > complete*, *recent > old*, *summaries > raw logs*, *structured > rambling*.

---

## 3. Short-term vs long-term context

```mermaid
flowchart LR
  subgraph ST[Short-term context - inside the window]
    A[System prompt] --- B[Recent messages] --- C[Current question]
  end
  subgraph LT[Long-term memory - outside the window]
    D[Conversation summaries]
    E[User facts/preferences DB]
    F[Vector store / documents]
  end
  LT -- retrieve only what's relevant --> ST
  ST -- save important facts --> LT
```

| | Short-term | Long-term |
|-|------------|-----------|
| Where | In the prompt (context window) | External: DB, files, vector store |
| Lifespan | This request/session | Across sessions |
| Limit | Token limit | Storage only (but must be retrieved) |
| Example | Last 6 chat turns | "User's name is Priya, prefers vegetarian" |

---

## 4. Conversation history management

The API is **stateless**, so **your app stores the history and resends it** each turn:

```ts
messages = [...history, { role: "user", content: newText }]   // send everything
history.push(newUser, assistantReply)                          // then store both
```

**Strategies (from simplest):**

| Strategy | How | Pros | Cons |
|----------|-----|------|------|
| **Full history** | Send everything | Perfect recall | Hits limit, expensive |
| **Sliding window** | Keep last N messages | Simple, cheap | Forgets early facts |
| **Summary + recent** | Summarize old, keep last N | Good balance | Summary can lose detail |
| **Retrieval-based** | Store all, fetch relevant bits | Scales forever | More engineering |

Rules for message arrays: roles should **alternate user/assistant** and start with a `user` message (provider-specific; check docs).

---

## 5. Context compression and summarization

**Compression** = fewer tokens, same useful information.

Ways to compress:
1. **Summarize** old turns (LLM call, ideally a cheap model).
2. **Rolling summary** — new summary = old summary + newly aged-out messages.
3. **Extract facts** — keep a list ("budget: 2000 USD", "dislikes crowds").
4. **Trim** boilerplate: remove greetings, duplicate text, huge tool outputs.
5. **Truncate** documents to the relevant section.

![History manager flow](images/02-history-manager-flow.svg)

*Figure 2 — One turn through a history manager: count → compress if needed → send → store.*

**A good summarization prompt says what to keep:**
> *"Keep names, numbers, decisions, preferences and open questions. Drop small talk. Max 120 words."*

⚠️ Summaries are **lossy**. Never summarize the system prompt or the latest turns; keep exact values (IDs, numbers, code) in a structured facts list.

---

## 6. Token budgeting

Plan the window like money:

```
window            = 200,000   (example)
reserve output    =   2,000   (max_tokens)
input budget      = 198,000
 ├ system         =     500
 ├ summary        =     300
 ├ docs           = 20,000    (cap!)
 ├ recent history =  4,000
 └ question       =     200
```

**Practical rules**
- Set a **target** well below the window (e.g. 50–70 %) — cheaper and more accurate.
- Count tokens with the provider's counter (`messages.countTokens`) or estimate `chars / 4`.
- Give each component a **cap** (e.g. max 3 retrieved chunks).
- Always **reserve output tokens**.
- Log usage per request so you can see where tokens go.

**Cost insight:** if each turn resends the full history, total tokens grow **quadratically** over a long chat (turn 10 pays for turns 1–9 again). Summaries and caching reduce this. *(Prompt caching: ask your provider's docs — it can make repeated prefixes much cheaper.)*

---

## 7. Why irrelevant context reduces answer quality

![Focused vs noisy](images/03-focused-vs-noisy-context.svg)

*Figure 3 — Same relevant facts; extra clutter distracts the model.*

- **Dilution:** attention is spread over more tokens, so key facts get less weight.
- **Distraction:** unrelated details can pull the answer off-topic or cause wrong "connections".
- **Conflicts:** old or contradictory info (an outdated price) may be used instead of the right one.
- **Cost + latency:** you pay for every useless token and wait longer.
- **Injection risk:** more untrusted text = more chances for hidden instructions.

✅ Fix: retrieve less but better, filter by relevance, deduplicate, order sensibly, and remove stale information.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| Context engineering | Choosing everything the model sees |
| Stateless | Model remembers nothing; you resend |
| Sliding window | Keep only last N messages |
| Rolling summary | Summary updated as messages age out |
| Token budget | Planned token allotment per component |
| Reserve output | Tokens kept free for the reply |
| Lost in the middle | Mid-context details get missed |
| Compression | Same info, fewer tokens |

## ⚠️ Common mistakes

1. Letting history grow until you hit an API error.
2. Forgetting to reserve tokens for the **output**.
3. Summarizing the *latest* turns (lose precision exactly when needed).
4. Stuffing the window "because it fits" — bigger input ≠ better answers.
5. Dropping the oldest message even when it holds the user's key requirement (store pinned facts separately).
6. Breaking role alternation after trimming messages.

---

## 💻 Hands-on task (2 h)

Code: [`code/history-manager.ts`](code/history-manager.ts) · demo: [`code/01-demo.ts`](code/01-demo.ts)

1. **Read** `HistoryManager` and trace one turn using Figure 2.
2. **Run** the demo with `maxInputTokens: 450`. Observe when summarization triggers.
3. **Test memory:** does the final answer still know the budget and preferences? If not, improve the summarization prompt.
4. **Token-limit handling:** set `maxInputTokens: 120` and confirm the hard-trim fallback works without crashing.
5. **Extend (pick two):**
   - Replace `estimateTokens` with `client.messages.countTokens`.
   - Add **pinned facts** (never summarized) as a separate list.
   - Add `exportState()` / `importState()` to save the conversation to a JSON file.
   - Show a live "context usage bar" in the console (`used / budget`).

## 🔗 Project 1 connection (1 h)

- Copy `history-manager.ts` into `src/` of Project 1.
- It becomes the engine for **"Maintain conversation history"** and **"Summarize long conversations"** requirements.
- Add a user-facing **"Summarize conversation"** command that calls the summarizer on the *entire* history and shows the result.
- Add a note in your README: *"Context strategy: rolling summary + last N turns."*

## ✅ Revision checklist

- [ ] I can explain context engineering vs prompt engineering.
- [ ] I can draw a token budget for a request.
- [ ] I know 4 history strategies and their trade-offs.
- [ ] I can explain a rolling summary.
- [ ] I can give 3 reasons irrelevant context hurts.
- [ ] My history manager survives a tiny token limit.

🗣️ **Explain-to-a-friend prompt:** *"Why does a chatbot forget things in a long conversation, and how would you fix it?"*

## 📚 Further reading

- Paper: *Lost in the Middle: How Language Models Use Long Contexts* (Liu et al., 2023)
- Provider docs: context windows, token counting, prompt caching (Anthropic / OpenAI / Google)
- Anthropic engineering blog on effective context engineering for agents

⬅️ [Day 2](../Day-02-Prompt-Engineering/notes.md) · ➡️ [Day 4 — Model Capabilities + Project 1](../Day-04-Model-Capabilities-and-Project/notes.md) · Flashcards: [flashcards.md](flashcards.md)
