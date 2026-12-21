# Day 6 — Agent Fundamentals

🎯 **Goal:** Understand what makes an AI *agent* different from a single LLM call, and build a basic agent loop from scratch — with tools, stopping conditions, an iteration limit and error handling.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file; study the three diagrams; re-read Day 5 (tool calling) if the loop feels unfamiliar |
| 💻 Code | 2 h | Read `code/agent.ts` line by line, run `run.ts`, then trigger every stop condition on purpose |
| 📝 Project + revision | 1 h | Sketch an "agent mode" for Project 1; flashcards; explain the loop to a friend |

---

## 🧠 The big picture in 30 seconds

A plain LLM call is **one question, one answer**. An **agent** is an LLM placed **inside a loop**: it looks at the goal, decides on an action (usually a tool call), sees the result, and decides again — until the goal is done or a safety limit is reached. The model supplies the *thinking*; your code supplies the *loop, tools and limits*.

> 💡 **Analogy:** an LLM is a **consultant you email once**. An agent is an **assistant you hand a task to**: they look things up, try things, check the results, and come back when they're done (or when you told them to stop).

Day 5 taught you one trip through tool calling. Today you **repeat that trip automatically** and decide when to stop.

---

## 1. What is an AI agent?

An **AI agent** is a system where an LLM **decides what to do next** to achieve a goal, **takes actions** through tools, and **uses the results** to choose further steps.

Five ingredients:

| Ingredient | In our code |
|------------|-------------|
| **Goal** | The user's request (`"Read expenses.txt and find the biggest category"`) |
| **Brain** | The LLM (`claude-sonnet-5-5`) that reasons about what to do |
| **Tools** | Functions the agent may use (`list_files`, `read_file`, `calculator`) |
| **Memory** | The `messages` array: goal, past steps and tool results |
| **Loop + limits** | Your `for` loop, iteration cap and stop checks |

Examples: a coding agent that edits files and runs tests; a research agent that searches, reads and summarizes; a support agent that looks up orders and issues refunds (with approval).

**Why it matters:** many real tasks need *several* steps whose order isn't known in advance. Agents handle that; fixed pipelines can't.

---

## 2. LLM vs agent

![Plain LLM call compared with an agent loop](images/01-llm-vs-agent.svg)

*Figure 1 — An LLM call is one step. An agent wraps the LLM in a loop with tools and memory.*

| | Plain LLM call | Agent |
|-|----------------|-------|
| Steps | One | Many, decided at run time |
| Can act in the world | No (text only) | Yes, via tools |
| Sees results of its actions | No | Yes, every iteration |
| Who decides what happens next | **You** (your code) | **The model** (within your limits) |
| Cost / latency | Low, predictable | Higher, variable |
| Failure modes | Wrong text | Wrong text + wrong actions + loops + runaway cost |
| Best for | Q&A, rewriting, classification | Open-ended multi-step tasks |

> 📌 There is a spectrum. A **workflow** (you fix the steps: classify → look up → answer) is simpler and more predictable than an **agent** (the model chooses the steps). Use the simplest thing that works; reach for an agent only when the steps can't be known in advance.

---

## 3. The agent loop

```text
messages = [ goal ]
repeat up to MAX_ITERATIONS times:
    response = LLM(messages, tools)          # reason
    add response to messages
    if response asks for no tool: return it  # done
    for each requested tool:
        result = run tool (validated, in try/catch)   # act
    add results to messages                  # observe
```

![The agent loop: perceive, reason, act, repeat](images/02-agent-loop.svg)

*Figure 2 — Each trip around the loop adds an observation to the history, so the next decision is better informed.*

```mermaid
flowchart TD
  G([Goal]) --> P[Perceive: goal + history + tool results]
  P --> R[Reason: LLM picks the next step]
  R -->|tool request| A[Act: validate and run the tool]
  A -->|tool_result added to history| P
  R -->|no tool needed| F([Final answer])
  P -.->|iteration cap, budget, stuck| S([Forced stop])
```

It is exactly the loop from Day 5 (`stop_reason: "tool_use"` → run tools → send `tool_result`) with three additions: **a goal that needs several steps, guards, and a reported stop reason.**

**Why it matters:** every agent framework (LangChain, LangGraph, the Agent SDKs) is a more featureful version of this ~60-line loop. Understanding it means you can debug any of them.

---

## 4. Perception, reasoning and action (conceptually)

| Stage | Meaning | In the code |
|-------|---------|-------------|
| **Perception** | Taking in the current situation: the goal, what has happened so far, and the newest tool results | The whole `messages` array is sent to the model each iteration |
| **Reasoning** | Deciding what to do next: which tool, with what arguments, or whether to stop | The model's response (`thought:` text + a `tool_use` block) |
| **Action** | Doing something in the world | `executeTool(...)`, which runs a function and returns an observation |

After action comes **observation** (the tool result), which becomes part of the next perception. That is why the loop is called *perceive → reason → act → observe*.

```text
Perceive : goal = "biggest expense category?"      history = []
Reason   : "I need the data first" -> read_file("expenses.txt")
Act      : file contents returned
Perceive : goal + file contents
Reason   : "Add each category's numbers" -> calculator("6200 + 2300")
Act      : 8500
...
Reason   : "I have everything" -> final answer (no tool)
```

> 💡 Some models also produce visible **reasoning text** before a tool call. Logging it (`thought:`) is the best way to understand *why* an agent did something. Check the provider docs for extended-thinking options.

**Why it matters:** when an agent misbehaves, ask which stage failed: did it see the wrong information (perception), choose badly (reasoning), or did the tool misbehave (action)?

---

## 5. Tool selection

Selection works as on Day 5 (see [Day 5, "How an LLM selects tools"](../Day-05-Structured-Outputs-and-Tool-Calling/notes.md)): the model matches the current need to tool **names and descriptions**. In an agent it happens **again every iteration**, so a small mistake can compound.

Tips for agents:

- **Few, sharp tools.** Three well-described tools beat twenty overlapping ones.
- **Describe sequence hints** in descriptions: "Use `list_files` first if you don't know the file name."
- **Make tools forgiving:** return helpful errors (`File not found. Try list_files`) so the agent can self-correct.
- **Make results small:** truncate big outputs (we cap `read_file` at 4,000 characters) or they flood the context window.
- **Order of calls is the model's job**, but you can steer with the system prompt ("use the calculator for all arithmetic").
- **Parallel calls:** the model may request several tools in one turn; run all of them and return all results.
- **Least privilege:** read-only tools by default. Add confirmation for anything destructive.

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Calls the wrong tool | Vague or overlapping descriptions | Rewrite descriptions to *distinguish* tools |
| Never uses a tool | Description doesn't say *when* | Add "Use this when…" |
| Invents arguments | Missing/unclear parameter descriptions | Add examples, enums |
| Calls the same tool forever | Tool result isn't informative | Return clearer results; add repeat detection |

**Why it matters:** in an agent, tool descriptions are the *steering wheel*.

---

## 6. Agent stopping conditions

An agent must know **when to stop**. There are four ways a loop can end:

![Four ways an agent loop can end](images/03-stopping-conditions.svg)

*Figure 3 — One happy path and three safety nets. Always report which one fired.*

| # | Condition | How we detect it | What to do |
|---|-----------|------------------|-----------|
| 1 | **Goal reached** | Response has no tool request (`stop_reason` is `end_turn`) | Return the answer |
| 2 | **Max iterations** | Loop counter hits the cap | Return a partial result and say why |
| 3 | **Stuck / repeating** | Same tool + same arguments seen 3 times | Nudge once, then stop |
| 4 | **Budget or fatal error** | Tokens or time exceeded; unrecoverable API error | Stop, report |

Other conditions you may add later: a **time limit**, a **cost limit**, a **user cancel**, or a **"human approval needed"** pause.

> ⚠️ "The model said it's done" is *not* proof the goal was met. For important tasks add a **verification** step (e.g. re-run the tests, check the output format) before accepting the final answer.

**Why it matters:** an agent without stop conditions is a very expensive infinite loop.

---

## 7. Iteration limits and error handling

### Iteration limits
- Pick a **maximum number of iterations** per task (we use 6; coding agents may use 20–50).
- Limit **tokens** too: input grows every iteration because the history is resent.
- When the cap is hit, **don't pretend success**: return `stopReason: "max_iterations"` plus what was gathered so far.
- Make the limit **configurable** (`MAX_ITER` in `run.ts`) so you can test it.

### Error handling (three layers)

| Layer | Example | Handling |
|-------|---------|----------|
| **Tool error** | File missing, bad arguments | Return `is_error: true` with a clear message; the agent often self-corrects (Day 5) |
| **Agent error** | Calls a non-existent tool, loops | Validate, detect repeats, nudge, then stop |
| **System error** | API down, rate limit, timeout | Retry with backoff (the SDK retries some automatically); then return `api_error` |

```ts
try {
  res = await client.messages.create({ ... });
} catch (e) {
  return { answer: `API error: ${e.message}`, stopReason: "api_error", ... };
}
```

**Safety extras:** sandbox file access to one folder (`safePath` in `tools.ts`), log every step, never `eval` model output, and require human approval for risky actions.

**Why it matters:** real agents fail in ordinary ways all the time. Good limits and errors make failure cheap and visible instead of expensive and silent.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| Agent | LLM in a loop that chooses actions (tools) to reach a goal |
| Workflow | Fixed sequence of steps you define; simpler than an agent |
| Agent loop | Perceive → reason → act → observe → repeat |
| Observation | The tool result fed back to the model |
| Memory (short-term) | The `messages` array; grows each iteration |
| Stop condition | Rule that ends the loop (done, cap, stuck, budget) |
| Iteration limit | Max trips around the loop |
| Repeated-call detection | Stops "same call again and again" |
| Token budget | Max total tokens across the run |
| Sandbox | Restricting tools (e.g. files) to a safe area |
| `stop_reason` | `tool_use` = go on; `end_turn` = finished |

---

## ⚠️ Common mistakes & gotchas

1. **No iteration cap** → runaway cost. Always set one.
2. **Cap only on iterations**, not tokens: history grows, so late iterations cost more.
3. **Treating "max iterations reached" as success.** Report it.
4. **Forgetting to append the assistant message** before the `tool_result` (the API rejects orphan results).
5. **Throwing inside tools** instead of returning `is_error: true`.
6. **Huge tool outputs** that fill the context window.
7. **Unsandboxed file/shell tools.** A model (or an injected instruction in a file!) can ask for `../../secrets`.
8. **Too many tools / vague descriptions** → wrong choices that compound over iterations.
9. **Using an agent when a workflow would do.** More freedom means more cost and less predictability.
10. **No logging.** You cannot debug a loop you cannot see.

---

## 💻 Hands-on task

Build a basic agent loop from scratch with **3 tools** that can **select and execute tools** and has a **maximum iteration limit**.

**Steps**
1. Setup from [`code/README.md`](code/README.md) (same packages as Day 5).
2. Read [`code/tools.ts`](code/tools.ts): identify the 3 tools, the sandbox (`safePath`) and the never-throws `executeTool`.
3. Read [`code/agent.ts`](code/agent.ts) and mark the four stages in the loop: perceive/reason (the API call), act (the tool loop), observe (`messages.push` results) and the **four stop conditions**.
4. Run `npx tsx run.ts`. Expected shape:

```text
GOAL: Read expenses.txt. Work out total spending, ...

[iteration 1/6] stop_reason=tool_use tokens so far=...
  act: read_file({"path":"expenses.txt"}) -> "Monthly expenses (INR)\nrent: 15000\n..."
[iteration 2/6] stop_reason=tool_use ...
  act: calculator({"expression":"15000 + 6200 + 1800 + 2300 + 2500 + 900"}) -> {"result":28700}
[iteration 3/6] ...
  act: calculator({"expression":"15000 / 28700 * 100"}) -> {"result":52.26...}
[iteration 4/6] stop_reason=end_turn ...

==== RESULT ====
stop reason : final_answer
iterations  : 4
answer      : Total 28,700 INR; rent is the biggest category (15,000), about 52.3% of the total.
```

(The exact number of iterations may differ; models sometimes combine calls.)

5. **Trigger each guard on purpose:**
   - `MAX_ITER=2` → `max_iterations`.
   - Goal `"Read missing.txt and summarize it"` → tool error and recovery.
   - Goal `"Read ../secrets.txt"` → sandbox refusal.
   - Temporarily lower `maxTotalTokens` to `500` → `token_budget`.
6. Remove "Never repeat a tool call" from the system prompt and see if repeat detection ever fires.

**Stretch goals**
- ⭐ Add a **time limit** (`Date.now()` check) as a fifth stop condition.
- ⭐ Add a 4th tool, `write_file`, that **asks for confirmation** in the terminal before writing.
- ⭐ Add a **verification step**: before accepting the final answer, make a second cheap call (Haiku) asking "does this answer the goal?".
- ⭐ Print an **estimated cost** per run using a `PRICING` table you fill in from the provider docs.
- ⭐ Save a full trace of every step to `trace.jsonl`.
- ⭐ Compare with a fixed **workflow** that does the same task in code: which is cheaper and more predictable?

---

## 🔗 Project connection (1 h block)

For **Project 1 — Multimodal AI Assistant** (Phase 2, Day 4) design an optional **"agent mode"**:

1. Reuse `runAgent` with tools such as `get_usage_stats` (tokens + cost so far), `calculator`, and `summarize_history`.
2. Show `stopReason`, iterations and tokens in the CLI footer next to the existing usage display.
3. Keep normal chat as a plain LLM call; switch to agent mode only for multi-step requests ("compare what this conversation would cost on the cheaper model").
4. Write 3–4 lines in the project README on **why the agent has an iteration cap and a token budget**.

---

## ✅ Revision checklist

- [ ] I can define an agent in one sentence and name its 5 ingredients.
- [ ] I can list 4 differences between an LLM call and an agent.
- [ ] I can write the agent loop in pseudocode from memory.
- [ ] I can explain perception, reasoning and action with an example.
- [ ] I can name the four stopping conditions and how each is detected.
- [ ] I know why a token budget is needed even with an iteration cap.
- [ ] I can describe three layers of error handling.
- [ ] I can say when to use a workflow instead of an agent.
- [ ] I know why file tools need a sandbox.

**🗣️ Explain it to a friend:** *"What's the difference between asking a chatbot a question and giving an AI agent a task?"* Use the consultant vs assistant analogy, and mention how you keep the assistant from working forever.

---

## 📚 Further reading

- Anthropic — *Building effective agents* (engineering article; workflows vs agents).
- Anthropic docs — *Tool use with Claude* (the agentic loop, `stop_reason`, handling tool results).
- OpenAI — *A practical guide to building agents*.
- Google — *Function calling with Gemini* docs.
- OWASP — *Top 10 for LLM Applications* (excessive agency, prompt injection).
- Yao et al., *ReAct: Synergizing Reasoning and Acting in Language Models* (the paper behind the reason–act pattern).
