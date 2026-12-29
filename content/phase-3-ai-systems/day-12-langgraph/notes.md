# Day 12 — LangGraph

🎯 **Goal:** Model an AI workflow as a graph with state, routing, loops, checkpoints and a human approval step.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file; compare with your [Day 10](../Day-10-AI-Workflow-Patterns/notes.md) workflow |
| 💻 Code | 2 h | Run `research.ts`; approve, reject and break it |
| 📝 Project + revision | 1 h | Sketch Project 2 as a graph; flashcards |

---

## 🧠 The big picture in 30 seconds

On Day 10 your `if` statements and loops *were* the workflow. **LangGraph** describes it as data: **nodes** (steps), **edges** (what runs next) and a shared **state**. Because the framework knows where it is, it can save progress, pause for a person and resume.

> 💡 **Analogy:** a board game. Squares are nodes, the paths are edges, your score sheet is the state, and you can save the board and continue tomorrow.

![Research workflow graph](images/01-research-graph.svg)

*Figure 1 — The graph you build today.*

---

## 1. Graph-based AI workflows

| Plain code | Graph |
|------------|-------|
| Flow hidden in `if` and `while` | Flow declared and inspectable |
| Crash loses progress | Checkpoints |
| Pausing for a human is custom work | `interrupt()` built in |
| Simple and direct | More setup |

Use a graph when a process has branches, loops, pauses or must survive restarts. Use plain code otherwise.

**Why it matters:** long-running agent work needs state you can see and save.

---

## 2. Nodes and edges

A **node** is a function; an **edge** says which node runs next. `START` and `END` mark the ends.

```ts
new StateGraph(State)
  .addNode("writer", writer)
  .addEdge(START, "writer")
  .addEdge("writer", END)
  .compile();
```

⚠️ A node name must not be the same as a state key.

**Why it matters:** small nodes are easy to test one at a time.

---

## 3. Graph state

The **state** is the shared record every node reads. A node returns **only the changes**.

```ts
findings: Annotation<string[]>({ reducer: (old, add) => old.concat(add), default: () => [] }),
draft: Annotation<string>,   // no reducer: the new value replaces the old
```

A **reducer** decides how an update merges. Append for lists, replace for single values.

**Why it matters:** most graph bugs are about state being overwritten or growing without limit.

---

## 4. Conditional routing

A function looks at the state and returns the **name of the next node**.

```ts
.addConditionalEdges("triage", (s) => (s.route === "quick" ? "quickAnswer" : "planner"),
  ["quickAnswer", "planner"])
```

The model may *produce* the label (structured output), but your function decides the path. The list shows the possible targets.

**Why it matters:** cheap questions skip expensive steps.

---

## 5. Loops

A loop is an edge that points back.

| Loop here | Stops when |
|-----------|-----------|
| `researcher` to itself | Every planned query is searched |
| `critic` to `writer` | The critic passes or 3 drafts exist |
| `approval` to `writer` | Approved, or the draft limit is reached |

Always have **your own counter**. `recursionLimit` is a safety net that throws an error.

**Why it matters:** uncapped loops cost money.

---

## 6. Checkpointing

A **checkpointer** saves the state after each step, grouped by `thread_id`.

```ts
const graph = builder.compile({ checkpointer: new MemorySaver() });
await graph.invoke(input, { configurable: { thread_id: "abc" } });
await graph.getState(config);   // current values and what runs next
```

| Checkpointer | Survives restart? |
|--------------|-------------------|
| `MemorySaver` | No, learning only |
| Database-backed (SQLite, Postgres packages) | Yes |

**Why it matters:** this is what makes pause, resume and recovery possible.

---

## 7. Human approval workflows

![Interrupt and resume sequence](images/02-interrupt-resume.svg)

*Figure 2 — The graph stops, waits and continues.*

```ts
const answer = interrupt({ draft: state.draft });   // pauses here
// later:
await graph.invoke(new Command({ resume: "approve" }), config);
```

**Rules**
- A checkpointer is required.
- The node **restarts from the top** on resume, so put side effects after the interrupt or in a later node.
- Don't wrap `interrupt()` in `try/catch`: it works by throwing.
- Fail closed: only an explicit `approve` publishes.

```mermaid
stateDiagram-v2
  [*] --> Running
  Running --> Paused: interrupt
  Paused --> Running: resume
  Running --> [*]
```

**Why it matters:** approval that survives a restart is what real products need.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| `StateGraph` | Builder for the graph |
| Node | Step function |
| Edge / conditional edge | Fixed / state-based next step |
| Reducer | Merge rule for a state key |
| Checkpointer | Saves state per thread |
| `thread_id` | Which saved run to use |
| `interrupt` / `Command` | Pause / resume |
| `__interrupt__` | Field in the result when paused |

---

## ⚠️ Common mistakes & gotchas

1. Forgetting the checkpointer before using `interrupt`.
2. Side effects before `interrupt` run twice.
3. A missing reducer overwrites a list.
4. A new `thread_id` on resume starts a new run.
5. Relying only on `recursionLimit`.
6. Using a graph for a straight line of two steps.

---

## 💻 Hands-on task

Build a multi-step research workflow with conditional routing and human approval.

**Steps**
1. Set up from [`code/README.md`](code/README.md).
2. `npm start -- "hello"`: the quick route.
3. `npm start`: watch the searches and critic.
4. Reject with *"add the hotel limit"* and read the new draft.
5. Approve and open `report.md`.
6. Read [`code/research.ts`](code/research.ts) and match each edge to Figure 1.

**Expected shape**

```text
  searching: remote work abroad approval
  searching: travel expense hotel limit
  critic: pass=true
=== DRAFT === ...
(paused before: approval)
Type "approve", or write what should change:
```

**Stretch goals**
- ⭐ Swap in a SQLite checkpointer and resume after restarting.
- ⭐ Search all queries in parallel.
- ⭐ Replace keyword search with your Day 9 hybrid search.

---

## 🔗 Project connection

Project 2's research agent can use this shape: plan, search, write, check, approve. See [Day 14](../Day-14-Knowledge-Research-Agent/notes.md).

---

## ✅ Revision checklist

- [ ] I can draw a graph with one branch and one loop.
- [ ] I know what a reducer does.
- [ ] I can write a conditional edge.
- [ ] I know why a checkpointer is needed for approval.
- [ ] I know what re-runs on resume.

**🗣️ Explain it to a friend:** *"How can a program wait three days for my approval?"*

---

## 📚 Further reading

- LangGraph JS documentation: Graph API, Persistence, Interrupts.
- Yao et al., *ReAct: Synergizing Reasoning and Acting in Language Models*.
