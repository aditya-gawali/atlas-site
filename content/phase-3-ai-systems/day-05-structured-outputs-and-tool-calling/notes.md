# Day 5 — Structured Outputs and Tool Calling

🎯 **Goal:** Learn how to make an LLM return data in an exact shape and how to let it *request* actions (weather, maths, database) that your code runs — safely, with validated arguments and graceful error handling.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file top to bottom; study the three diagrams; skim the provider's tool-use docs |
| 💻 Code | 2 h | Run `code/01-structured-output.ts`, then build and extend `code/02-assistant.ts` + `tools.ts` |
| 📝 Project + revision | 1 h | Add 2 tools to Project 1; flashcards; explain the loop to a friend |

---

## 🧠 The big picture in 30 seconds

An LLM can only produce **text**. It cannot check the weather, query your database or do reliable arithmetic. **Tool calling** fixes that: you *describe* your functions to the model, the model replies "please call `get_weather` with `{city: "Pune"}`", **your code** runs it, and you hand the result back so the model can write the final answer. **Structured outputs** are the same idea used for a different goal: forcing the reply into a JSON shape your program can parse.

> 💡 **Analogy:** the model is a **manager who can only write notes**. You give them a menu of assistants (tools). They write "ask the weather desk about Pune"; you (the app) walk over, ask, and bring the answer back. The manager never touches the phone.

---

## 1. Structured outputs

Normally a model answers in free text. Programs need **predictable data**: fields, types, allowed values.

```text
Free text : "It sounds like a billing issue, fairly urgent I'd say."
Structured: { "category": "billing", "urgency": 4, "needs_human": true }
```

Ways to get structured output (from weakest to strongest):

| Approach | How | Reliability |
|----------|-----|-------------|
| Ask nicely in the prompt | "Reply only with JSON like …" | Often works, sometimes adds prose or breaks |
| Few-shot examples | Show 2-3 example JSON replies (Day 2 technique) | Better |
| **Schema-constrained output** | Give a JSON Schema (Gemini: `responseMimeType` + `responseJsonSchema`), or force a function call | Best |
| Always: **validate in your code** | Parse + check with zod/Ajv, retry on failure | Required in production |

📌 Provider features and parameter names change often — check the docs of the provider you use. `code/01-structured-output.ts` uses Gemini's JSON output mode. The portable alternative is to define a tool whose parameters are your desired shape and **force** the model to call it.

**Why it matters:** structured output turns the LLM from a chatty writer into a **component** other code can depend on (classification, extraction, routing, form filling).

---

## 2. JSON Schema

**JSON Schema** is a standard way to describe the shape of JSON: which keys exist, their types, which are required, which values are allowed.

```json
{
  "type": "object",
  "properties": {
    "city":  { "type": "string", "description": "City name, e.g. Pune" },
    "units": { "type": "string", "enum": ["celsius", "fahrenheit"] },
    "days":  { "type": "integer", "minimum": 1, "maximum": 7 }
  },
  "required": ["city"]
}
```

| Keyword | Meaning |
|---------|---------|
| `type` | `string`, `number`, `integer`, `boolean`, `array`, `object`, `null` |
| `properties` | the allowed keys and a sub-schema for each |
| `required` | keys that **must** be present |
| `enum` | the value must be one of a fixed list |
| `description` | plain-English hint — **the model reads this!** |
| `items` | schema for array elements |
| `minimum` / `maximum` / `maxLength` | numeric and length limits |

Two jobs, one schema: it **tells the model** what to produce and lets **your code check** what came back.

**Why it matters:** a precise schema (especially `enum` and `description`) is the cheapest way to cut wrong or invented values.

---

## 3. Function calling (tool use)

**Function calling** = the model asks *your app* to run a named function with arguments. The model does **not** execute anything.

The full cycle:

1. You send the user's question **plus tool definitions**.
2. The model either answers directly, or replies with a **`functionCall`** part (name + args), listed in `response.functionCalls`.
3. Your app **validates** the arguments and **runs** the function.
4. You send a **`functionResponse`** part back (in a user turn) with the matching `id` and `name`.
5. The model reads the result and writes the final answer (or asks for another tool).

![The tool-calling loop between your app, the LLM and the tools](images/01-tool-calling-loop.svg)

*Figure 1 — Steps 2–5 repeat until the model stops asking for tools. Your app is the only part that runs code.*

```mermaid
sequenceDiagram
  participant U as User
  participant A as Your app
  participant M as LLM
  participant T as Weather API
  U->>A: "Is it hot in Pune?"
  A->>M: question + tool definitions
  M-->>A: functionCall get_weather {city: "Pune"}
  A->>T: GET weather for Pune
  T-->>A: 31 C, wind 9 km/h
  A->>M: functionResponse {temperature_c: 31 ...}
  M-->>A: "Yes, about 31 C right now."
  A-->>U: final answer
```

> 💡 The model's turn containing the `functionCall` **must stay in the history**, unchanged: it can carry thought signatures that the API needs back.

Other providers (names differ, idea is identical): OpenAI uses `tools` and returns `tool_calls`, with results sent as `role: "tool"`; Anthropic uses `tool_use` / `tool_result` blocks.

**Why it matters:** this loop is the core of every AI agent. Tomorrow's topics build directly on it.

---

## 4. How an LLM selects tools

The model does not run a hidden "router". It simply **predicts the next tokens**, and because it was trained on many tool-use examples, a well-formed function call is a likely continuation when:

- the **user's request** matches a tool's **description** (“what's the weather” → `get_weather`),
- the request needs something the model can't do reliably itself (live data, exact maths, private data),
- the tool's **name and parameter names** are self-explanatory.

So *selection quality depends almost entirely on the text you write*: names, descriptions and parameter descriptions.

**You can steer it with `toolConfig.functionCallingConfig.mode`:**

| Mode | Effect |
|------|--------|
| `AUTO` (default) | Model decides: answer directly or call a tool |
| `ANY` | Must call *some* tool |
| `ANY` + `allowedFunctionNames` | Must call one of the named tools |
| `NONE` | Tools are visible but must not be used |

**Other facts**
- The model can call **several tools in one reply** (parallel calls). Answer *all* of them in the next message.
- Every tool definition costs **input tokens on every request** — 3 sharp tools beat 30 vague ones.
- With many similar tools the model picks wrongly more often. Make descriptions *distinguish* the tools.

**Why it matters:** if the model picks the wrong tool, the first thing to fix is your description, not your code.

---

## 5. Tool definitions and parameters

A tool definition has three parts:

![Annotated tool definition: name, description, parameters](images/02-tool-definition-anatomy.svg)

*Figure 2 — The model reads all three; the description is the most important.*

```ts
{
  name: "query_orders",
  description:
    "Search the orders database. All filters are optional and combined with AND. " +
    "Returns id, customer, product, amount (INR) and status.",
  parametersJsonSchema: {
    type: "object",
    properties: {
      customer:   { type: "string", description: "Exact customer name" },
      status:     { type: "string", enum: ["pending", "shipped", "delivered"] },
      min_amount: { type: "number", description: "Only orders >= this amount (INR)" },
    },
  },
}
```

**Good tool design checklist**

| Do | Don't |
|----|-------|
| `get_weather`, `query_orders` (verb + noun) | `tool1`, `doStuff` |
| Say *what it does, what it returns, when to use it* | One vague line: "weather tool" |
| Use `enum` for fixed choices | Free-text strings you must parse |
| Mark truly needed params `required` | Make everything required (or nothing) |
| Include units in the text (°C, INR) | Leave units implicit |
| Small, single-purpose tools | One giant `do_anything(action, args)` |
| Return compact JSON with only what's needed | Dump 5,000 rows into the context |

**Why it matters:** tool definitions are *prompts*. Treat them with the same care as a system prompt.

---

## 6. Validating tool arguments

⚠️ **The model's arguments are untrusted input**, exactly like data from a web form. Even with a schema the model can:

- omit a required field or send the wrong type (`"limit": "five"`),
- invent an enum value (`"status": "dispatched"`),
- send extreme values (`"limit": 1000000`),
- be tricked by text in the conversation (prompt injection) into calling a tool with hostile arguments.

So validate **before** running anything:

```ts
const parsed = validator.safeParse(call.args);     // zod
if (!parsed.success) {
  // Do NOT run the tool. Tell the model exactly what was wrong.
  return { is_error: true, content: "Invalid arguments: status: expected pending | shipped | delivered" };
}
```

![Validate, run and report errors back to the model](images/03-validation-and-errors.svg)

*Figure 3 — Unknown tool, invalid args and runtime failures all become an error result the model can read.*

**Validation checklist**
- ✅ Known function name? ✅ Types and required fields? ✅ Ranges (`max(20)`), lengths, enums?
- ✅ **Never** pass model output to `eval`, a shell, or string-built SQL. Use a parser (like the calculator in `tools.ts`) or **parameterized queries**.
- ✅ Give the model **least privilege**: read-only tools by default; confirm with the user before anything destructive (delete, pay, send).

**Why it matters:** the schema is a *request*, not a guarantee. Validation is what makes tools safe.

---

## 7. Handling tool execution errors

Things go wrong: the API is down, the city doesn't exist, the DB times out, the expression divides by zero. **Don't crash the loop.** Catch the error and return it as a `functionResponse` whose `response` is `{ error: "..." }` (our `executeTool` flags this with `is_error`):

```ts
try {
  const out = await tool.run(args);
  return { content: JSON.stringify(out), is_error: false };
} catch (e) {
  return { content: `Tool failed: ${e.message}`, is_error: true };
}
```

What the model does next is often impressive: it **fixes its arguments and retries**, picks another tool, or **explains the problem** to the user.

| Error type | Example | Good response |
|------------|---------|---------------|
| Unknown tool | `get_wether` | `is_error` + list of valid names |
| Invalid args | missing `city` | `is_error` + which field and why |
| Not found | "City not found: Atlantis" | `is_error` — a normal outcome, not a crash |
| Transient (network, 5xx) | HTTP 503 | retry in *your* code (1-2 times with backoff) before telling the model |
| Timeout | slow database | abort via `AbortController`/timeout, report |
| Dangerous request | delete everything | refuse in code, say why |

**Loop safety:** cap the number of turns (`MAX_TURNS = 5`), cap result size, and log every call (name, args, duration, error) — that log is your best debugging tool.

**Why it matters:** in production most tool calls that "fail" are not bugs but expected events. A good error message turns many failures into self-corrections.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| Structured output | Model reply constrained to a JSON shape |
| JSON Schema | Standard format describing JSON types, required keys, enums |
| Tool / function | A capability you describe to the model and run yourself |
| `tools` | Array of definitions sent with the request |
| `functionCall` part | Model's request: `id`, `name`, `args` |
| `functionResponse` part | Your reply: `id`, `name`, `response` (`output` or `error`) |
| `response.functionCalls` | Non-empty means the model is waiting for results |
| `finishReason` | Why generation stopped (`STOP`, `MAX_TOKENS`, `SAFETY`) |
| Function calling mode | `AUTO` / `ANY` / `NONE` |
| Parallel tool calls | Several `functionCall` parts in one reply |
| zod / Ajv | Libraries to validate data against a schema in your code |

---

## ⚠️ Common mistakes & gotchas

1. **Trusting the arguments.** Always validate; never `eval` or concatenate SQL.
2. **Vague descriptions** → wrong tool or wrong parameters. Rewrite the description first.
3. **Forgetting the model's `functionCall` turn** in history, or mismatching the call `id`.
4. **Answering only one of several parallel tool calls.** Every `functionCall` needs a `functionResponse`.
5. **Throwing on tool errors** instead of returning the error to the model.
6. **No loop cap** → runaway cost if the model keeps calling tools.
7. **Huge tool results** (whole tables, big HTML) that flood the context window (see Phase 2, Day 3). Summarize or paginate.
8. **Letting the model do maths** when you have a calculator tool: say "always use the calculator" in the description.
9. **Too many tools** — slower, costlier, more mistakes. Start with the minimum.
10. **Assuming a schema guarantees valid output.** It makes it likely; validation makes it certain.

---

## 💻 Hands-on task

Build an AI assistant that can call a **weather API**, a **calculator** and a **database query function**.

**Steps**
1. Setup: follow [`code/README.md`](code/README.md) (`npm install`, put `GEMINI_API_KEY` in `.env`).
2. Warm-up (20 min): run [`code/01-structured-output.ts`](code/01-structured-output.ts). Add a field (e.g. `language`) to **both** the zod schema and the JSON Schema; see what breaks if you forget one.
3. Read [`code/tools.ts`](code/tools.ts) slowly. For each of the 3 tools identify: the description, the JSON Schema, the zod validator, the implementation.
4. Run [`code/02-assistant.ts`](code/02-assistant.ts) with its default question. You should see two or three tool calls and then a final answer.
5. Break things on purpose and read the console:
   - `"What is 10 / 0?"` → calculator error flows back.
   - `"Weather in Atlantis"` → *not found* error.
   - `"Show orders with status dispatched"` → the enum rejects it (or the model avoids it).
6. Rewrite one tool description to be vaguer. Does the model still choose correctly? Restore it.

**Expected output (shape, not exact numbers)**

```text
USER: What's the weather in Pune? Also, what is the total of all of Priya's orders plus 18% GST?

[turn 1] finish=STOP in=... out=...
  -> get_weather({"city":"Pune"}) ok: {"city":"Pune","country":"India","temperature_c":..,"wind_kmh":..}
  -> query_orders({"customer":"Priya"}) ok: [{"id":1001,...},{"id":1003,...}]
[turn 2] finish=STOP in=... out=...
  -> calculator({"expression":"(2499 + 799) * 1.18"}) ok: {"result":3891.64}
[turn 3] finish=STOP in=... out=...

ASSISTANT: Pune is currently ... Priya's orders total 3,298 INR, which is 3,891.64 INR with 18% GST.
```

**Stretch goals**
- ⭐ Replace the in-memory array with **SQLite** (`better-sqlite3`) using **parameterized queries** only.
- ⭐ Add a **retry with backoff** inside `getWeather` for HTTP 5xx.
- ⭐ Add a `create_order` tool that requires **user confirmation** in the terminal before it runs.
- ⭐ Log every tool call (name, args, ms, error) to a `tool-log.jsonl` file.
- ⭐ Set `toolConfig: { functionCallingConfig: { mode: FunctionCallingConfigMode.ANY } }` and observe the difference.
- ⭐ Port the loop to another provider's SDK and compare the message formats.

---

## 🔗 Project connection (1 h block)

Extend **Project 1 — Multimodal AI Assistant** (built on Phase 2, Day 4) with tools:

1. **`get_usage_stats`** — returns the session's input/output tokens and estimated cost from your existing usage tracker, so the user can ask "how much have I spent so far?".
2. **`calculator`** — reuse `tools.ts` for exact cost maths (e.g. "what would this conversation cost on the cheaper model?").
3. *(optional)* **`switch_model`** — lets the user say "use the cheaper model" and have the assistant change the active model (add a confirmation step).

Reuse `executeTool` as-is. Write 3-4 lines in the project README on *why tools use validation + `is_error`*.

---

## ✅ Revision checklist

- [ ] I can explain why a model cannot "run" a function itself.
- [ ] I can draw the 6-step tool-calling loop from memory.
- [ ] I can write a JSON Schema with `required`, `enum` and `description`.
- [ ] I know which part of a tool definition influences tool selection most.
- [ ] I can name the three function calling modes and one use for each.
- [ ] I can list four ways model-produced arguments can be wrong.
- [ ] I know why I return `is_error: true` instead of throwing.
- [ ] I know why the loop needs a maximum number of turns.
- [ ] I can explain why `eval` on model output is dangerous.

**🗣️ Explain it to a friend:** *"An AI chatbot says it checked the weather. What actually happened between the chatbot, the app and the weather service?"* Use the manager-and-assistants analogy, in under 2 minutes.

---

## 📚 Further reading

- Anthropic docs — *Tool use with Claude* (overview, defining tools, handling tool calls, `tool_choice`).
- OpenAI docs — *Function calling* and *Structured Outputs*.
- Google AI docs — *Function calling with Gemini*.
- json-schema.org — *Understanding JSON Schema* (the official guide).
- zod documentation (zod.dev) — `safeParse`, enums, defaults.
- OWASP — *Top 10 for LLM Applications* (prompt injection and insecure output handling).
