# Day 6 — Hands-on code

## Setup

Same as Day 5 (`@anthropic-ai/sdk`, `zod`, `tsx`, `ANTHROPIC_API_KEY`). In a new or existing folder:

```bash
npm init -y
npm pkg set type=module   # the scripts use ES modules (top-level await)
npm i @anthropic-ai/sdk zod tsx
# PowerShell:  $env:ANTHROPIC_API_KEY = "sk-ant-..."
```

Node 20.11+ is needed for `import.meta.dirname` (on older Node, replace it with `dirname(fileURLToPath(import.meta.url))`).

## Files

| File | Purpose | Command |
|------|---------|---------|
| `agent.ts` | The agent loop: perceive, reason, act, with 4 stop conditions | (imported) |
| `tools.ts` | 3 tools: `list_files`, `read_file` (sandboxed to `workspace/`), `calculator` | (imported) |
| `run.ts` | Command-line runner that prints the stop reason, iterations and tokens | `npx tsx run.ts` |
| `workspace/` | Sample files the agent may read (`expenses.txt`, `todo.txt`) | — |

## Try these

```bash
npx tsx run.ts                                        # default goal: analyse expenses.txt
npx tsx run.ts "Which tasks are in todo.txt?"
npx tsx run.ts "Read missing.txt and summarize it"    # error recovery
```

Force the iteration limit to trigger (PowerShell):

```powershell
$env:MAX_ITER = "2"; npx tsx run.ts
```

## What to watch

- Each `[iteration n/max]` line is one trip around the loop; `thought:` is the model's short reasoning, `act:` is the tool it chose.
- The run always ends with a **stop reason**: `final_answer`, `max_iterations`, `repeated_call`, `token_budget` or `api_error`.
- Expected answer for the default goal: total 28,700 INR, biggest category rent (15,000), about 52.3%.

> Model ids and SDK details change: check the provider docs if a call fails.
