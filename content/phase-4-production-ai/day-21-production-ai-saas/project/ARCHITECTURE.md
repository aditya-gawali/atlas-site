# Architecture

## Request path

1. Route wrapper (`lib/http.ts`): origin check, session, rate limit, error handling, latency log.
2. Input guardrail and plan limit (`lib/guardrails.ts`, `lib/limits.ts`).
3. History built by the server (`lib/history.ts`).
4. Agent with role-based tools (`lib/agent.ts`), retrieval filtered by tenant (`lib/rag.ts`).
5. Stream passes through the output redactor, then reaches the browser.
6. Token usage and tool names are recorded (`lib/log.ts`).

## Decisions

| Decision | Why | Change it when |
|----------|-----|----------------|
| One SQLite file | No servers to run | More than one app instance: use Postgres |
| Compare every chunk | Simple and exact | Search gets slow: use a vector index |
| In-memory rate limit | Few lines | More than one instance: shared store |
| One workspace per user | Simpler permissions | Users need several: add a membership table |
| Server-owned history | A client cannot forge past turns or approvals | Keep this |
| Plan changes only by webhook | The browser redirect can be faked | Keep this |

## Threats and defences

| Threat | Defence | Gap |
|--------|---------|-----|
| Reading another tenant's data | `org_id` and visibility in every query | Needs tests whenever queries change |
| Prompt injection in documents | Data-not-instructions rule, read tools scoped to user, delete needs approval | Answers can still be misled |
| Password guessing | scrypt, attempt limits | No multi-factor login |
| Cross-site requests | SameSite cookie and origin check | No separate CSRF token |
| Leaked secrets | Server-only env, redaction of documents, output and logs | Patterns miss unknown formats |
| Forged payment events | Stripe signature check | Only two event types handled |

## Not included

Email verification, password reset, invitations by email, data export and deletion requests, backups, HTTPS termination, and a hosted tracing tool (see Day 16 for Langfuse).
