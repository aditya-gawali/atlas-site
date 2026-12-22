# Day 10 — Hands-on code

A support desk built as a **workflow**: classify → route → handle, with parallel lookups, reflection and human approval.

## Setup

```bash
npm init -y
npm pkg set type=module   # the scripts use ES modules (top-level await)
npm i @anthropic-ai/sdk zod tsx
# PowerShell:  $env:ANTHROPIC_API_KEY = "sk-ant-..."
```

## Files

| File | Purpose |
|------|---------|
| `llm.ts` | `ask()` for text, `askJson()` for validated structured output |
| `data.ts` | Fake orders and customers, ownership checks, idempotent refund |
| `approval.ts` | Human-in-the-loop prompt and audit log |
| `handlers.ts` | Order status (parallel), refund (sequential + approval), tech support (reflection), general |
| `workflow.ts` | **The hands-on task:** classify and route |
| `plan-execute.ts` | Plan-and-execute demo with a read-only allowlist |

## Run it

```bash
npx tsx workflow.ts "Where is my order A101?"
npx tsx workflow.ts "I want a refund for order A100"       # asks for approval
npx tsx workflow.ts "Refund order A102 please"             # too old: rejected by code
npx tsx workflow.ts "Refund order B200"                    # not your order
npx tsx workflow.ts "My VPN keeps disconnecting"
npx tsx plan-execute.ts "Summarise orders A100 and A101 and tell me which has not arrived"
```

## What to watch

- `ROUTE` shows the intent, confidence and extracted order id.
- `[parallel]` prints how long three lookups took together.
- `[reflection n]` shows whether the critic passed the draft.
- The approval prompt needs a real terminal. When input is piped it rejects by default.
- `approvals.log` records every decision. It holds customer data, so don't commit it.

> Model ids and SDK details change: check the provider docs if a call fails.
