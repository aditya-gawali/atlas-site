# Day 2 — Prompt Engineering

🎯 **Goal:** Learn how to *talk* to an LLM so you get accurate, well-formatted, repeatable answers — and know where prompting stops working.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file; skim your provider's prompt-engineering guide |
| 💻 Code | 2 h | Run `code/01-five-prompts.ts`, build + test the template in `02-prompt-template.ts` |
| 📝 Project + revision | 1 h | Add a system prompt + template to Project 1; flashcards; fill the comparison table |

---

## 🧠 The big picture in 30 seconds

The model only sees **the text you give it**. A **prompt** is that text. Clear, specific, well-structured prompts → better answers. Think of the LLM as a **very smart new intern who has zero context**: it needs the role, the task, the rules, an example and the output format spelled out.

> 💡 **Analogy:** ordering at a restaurant. "Food please" (vague) vs "Margherita pizza, thin crust, no olives, cut in 8" (specific).

---

## 1. System, user and assistant messages

![Message roles](images/01-message-roles.svg)

*Figure 1 — The three roles that make up a chat request.*

| Role | Who writes it | Purpose |
|------|---------------|---------|
| `system` | Developer | Persona, rules, tone, format, safety boundaries |
| `user` | End user (or your code) | The request / input data |
| `assistant` | The model (or you, as *pre-filled* examples) | Previous replies; can seed few-shot examples |

```ts
await ai.models.generateContent({
  model: "gemini-3.5-flash-lite",
  config: { systemInstruction: "You are a polite support agent. Answer in 3 bullets." }, // system
  contents: [
    { role: "user", parts: [{ text: "Where is my order?" }] },              // user
    { role: "model", parts: [{ text: "Could you share your order ID?" }] }, // earlier reply
    { role: "user", parts: [{ text: "It's #123" }] },                       // new turn
  ],
});
```

📌 In Gemini the system prompt is `config.systemInstruction` and the assistant role is called `model`; in Anthropic's API `system` is a separate parameter; in OpenAI's it's a message with `role: "system"` (or `developer`). Same idea.

---

## 2. Zero-shot prompting

**Ask directly, no examples.** Works for common tasks because the model already knows them.

```
Translate to French: "Good morning"
```

✅ Fast, cheap · ⚠️ Output format may vary · Best for simple/common tasks.

---

## 3. Few-shot prompting

**Show 2–5 examples** of input → ideal output, then give the real input. The model copies the *pattern* (format, tone, labels).

```
"The food was cold."     → NEGATIVE
"Loved the service!"     → POSITIVE
"It was okay, nothing special." → ?
```

Tips
- Examples should be **diverse** and **correct** (the model copies mistakes too).
- Keep the **same format** across examples.
- Include a tricky edge case.
- More examples = more tokens = more cost.

---

## 4. Chain-of-thought (CoT) and reasoning prompts

Asking the model to **reason step by step** before answering improves multi-step math, logic and planning, because each written step becomes context for the next token.

```
Q: A shirt costs ₹800 with 25% discount, then 18% GST on the discounted price. Final price?
Think step by step, then give the final answer on its own line.
```

![Prompting techniques](images/02-prompting-techniques.svg)

*Figure 2 — Zero-shot vs few-shot vs chain-of-thought.*

📌 Notes
- Some newer "reasoning models" think internally by default; you don't need to force CoT — check the provider docs.
- Don't trust displayed reasoning blindly; it can be wrong but sound convincing.
- CoT costs extra output tokens. Skip it for simple tasks.
- For production, ask for reasoning in a separate tag (`<thinking>`) and parse only `<answer>`.

---

## 5. Role prompting

Give the model a role/persona to steer vocabulary, depth and perspective.

```
You are a senior security engineer reviewing code for a junior developer.
Explain issues kindly and show the fix.
```

✅ Changes tone and expertise level · ⚠️ A role doesn't give the model new knowledge, and "You are the world's best expert" adds little. Be specific about **audience and style** instead.

---

## 6. Structured prompting techniques

A good prompt has predictable parts:

![Anatomy of a prompt](images/03-prompt-anatomy.svg)

*Figure 3 — Role · Task · Context · Constraints · Examples · Format.*

**Techniques that work**
1. **Be explicit:** say *what*, *for whom*, *how long*, *what format*.
2. **Delimit input:** `<document>…</document>` or triple quotes so data can't be mistaken for instructions (also helps against prompt injection).
3. **Say what TO do**, not only what not to do.
4. **Specify the output format:** JSON schema, table, bullet count. Example: *"Return only JSON with keys a, b, c."*
5. **Allow "I don't know":** *"If the answer isn't in the text, reply 'not found'."* → fewer hallucinations.
6. **Break big tasks into steps** (prompt chaining).
7. **Ask for quotes/evidence** from the provided text.
8. **Iterate:** change one thing at a time and compare.

```mermaid
flowchart LR
  A[Write prompt v1] --> B[Run on 5-10 test inputs]
  B --> C{Good enough?}
  C -- No --> D[Fix ONE thing:<br/>clarity / example / format / constraint]
  D --> B
  C -- Yes --> E[Save as reusable template]
```

---

## 7. Prompt templates and reusable prompts

A **template** = a prompt with **placeholders** filled at runtime.

```ts
const template = (review: string) => `
You are a product analyst.
Return JSON {"sentiment": "...", "issues": [...]}
<review>${review}</review>`;
```

Why: consistency, easier testing, version control, fewer bugs. See [`code/02-prompt-template.ts`](code/02-prompt-template.ts) for a typed `renderPrompt()` helper.

Good habits: keep prompts in files/constants, **version** them (`v1`, `v2`), and keep a small set of **test inputs** to compare versions.

---

## 8. Hallucinations and prompt limitations

**Hallucination** = fluent, confident, **wrong** output (fake citations, invented numbers, made-up APIs).

| Why it happens | How to reduce it |
|----------------|------------------|
| Predicts plausible text, not verified truth | Provide source text and say "answer only from this" |
| Knowledge cutoff / missing data | Give current info as context (later: RAG, tools) |
| Pressure to answer | Explicitly allow "I don't know" |
| High temperature | Lower temperature for factual tasks |
| Long vague tasks | Break into steps, verify outputs |

**Prompting limits:** it can't add knowledge the model lacks, can't guarantee 100% format compliance (validate + retry in code), and long prompts can bury instructions. Prompts are *suggestions* — security rules must be enforced in code, not only in prompts.

---

## 📋 Cheat sheet

| Technique | When | Example cue |
|-----------|------|-------------|
| Zero-shot | Simple, common tasks | "Summarize in 2 lines" |
| Few-shot | Custom format/labels | 2–5 input→output pairs |
| Chain-of-thought | Math, logic, planning | "Think step by step" |
| Role | Tone/expertise | "You are a senior…" |
| Delimiters | Separate data from instructions | `<doc>…</doc>` |
| Format spec | Machine-readable output | "JSON with keys…" |
| Escape hatch | Avoid hallucinating | "If unknown, say 'unknown'" |

## ⚠️ Common mistakes

1. Vague prompts ("make it better").
2. Changing many things at once, so you can't tell what helped.
3. Contradictory instructions in one prompt.
4. Mixing user data into instructions with no delimiters.
5. Trusting JSON output without validating/parsing safely.
6. Giving only negative rules ("don't be long") instead of positive ones ("max 3 bullets").

---

## 💻 Hands-on task (2 h)

1. Run `code/01-five-prompts.ts` — five styles for the same task.
2. **Score each output (1–5)** in this table:

| # | Prompt style | Accuracy | Format followed | Completeness | Tokens (in+out) | Notes |
|---|--------------|----------|-----------------|--------------|-----------------|-------|
| 1 | Zero-shot bare | | | | | |
| 2 | Zero-shot + instruction | | | | | |
| 3 | Role + constraints | | | | | |
| 4 | Few-shot | | | | | |
| 5 | Structured + step-by-step | | | | | |

3. Pick the winner. Why did it win? Was it worth its token cost?
4. Build your **own reusable template** with `renderPrompt()` for a *different* task (e.g. email summarizer, bug-report triage).
5. Test the template on 5 inputs including 1 tricky edge case.

**Stretch goals**
- Parse the JSON output with `JSON.parse` in a `try/catch` and retry once on failure.
- Test an input *designed to hallucinate* (ask about a fake product) and add an "unknown" rule.

## 🔗 Project 1 connection (1 h)

- Create `src/prompts.ts` with a **system prompt** for the assistant (tone, safety, format) and a `renderPrompt` helper.
- Add a `PROMPT_VERSION` constant and log it with each request.
- Draft the prompt you'll later use for **conversation summarization** (Day 3).

## ✅ Revision checklist

- [ ] I can explain system vs user vs assistant roles.
- [ ] I know when to choose zero-shot, few-shot, or CoT.
- [ ] I can list the 6 parts of a structured prompt.
- [ ] I can name 3 ways to reduce hallucinations.
- [ ] I can explain why delimiters matter.
- [ ] My reusable template is saved and tested.

🗣️ **Explain-to-a-friend prompt:** *"Why does adding two examples to a prompt change the model's answer?"*

## 📚 Further reading

- Anthropic docs — *Prompt engineering overview*
- OpenAI docs — *Prompt engineering guide*
- Paper: *Chain-of-Thought Prompting Elicits Reasoning in LLMs* (Wei et al., 2022)
- Paper: *Language Models are Few-Shot Learners* (GPT-3, 2020)

⬅️ [Day 1](../Day-01-LLM-Fundamentals/notes.md) · ➡️ [Day 3 — Context Engineering](../Day-03-Context-Engineering/notes.md) · Flashcards: [flashcards.md](flashcards.md)
