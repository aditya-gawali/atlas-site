# Project 3 — AI SaaS Knowledge Assistant

Businesses upload internal documents and get their own AI assistant with accounts, access control, usage limits and billing. A learning project: read the limits in [ARCHITECTURE.md](ARCHITECTURE.md) before using it for real.

## Run locally

```bash
npm install
cp .env.example .env      # then add your GEMINI_API_KEY
npm run dev               # open http://localhost:3000
```

Node 22+. Click **Create workspace** to register.

## Run with Docker

```bash
docker compose up --build
```

Data is kept in the `app-data` volume. Secrets come from `.env` at run time.

## Payments (Stripe test mode)

1. In the Stripe dashboard (test mode), create a recurring price and put its id in `STRIPE_PRICE_ID`.
2. Put your test secret key in `STRIPE_SECRET_KEY`.
3. Forward webhooks and copy the printed signing secret into `STRIPE_WEBHOOK_SECRET`:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

4. Press **Upgrade** and pay with a Stripe test card from their documentation.

## MCP

```bash
npm run mcp:token -- you@example.com
```

Add to your MCP client's configuration, using absolute paths:

```json
{
  "mcpServers": {
    "knowledge": {
      "command": "node",
      "args": ["/path/to/project/node_modules/tsx/dist/cli.mjs", "/path/to/project/mcp/server.ts"],
      "env": { "MCP_TOKEN": "paste-token", "GEMINI_API_KEY": "your-key", "DB_PATH": "/path/to/project/data/app.db" }
    }
  }
}
```

## Evaluate

```bash
npm run eval
```

Ingests the Day 8 sample documents into a temporary database and fails below 80% correct.

## Monitor

`GET /api/health` for uptime; `GET /api/metrics` (signed in as owner) for the last 24 hours. Logs are JSON lines on the console.

## Layout

| Folder | Contents |
|--------|----------|
| `app/` | Pages and API routes |
| `lib/` | Auth, data, guardrails, limits, RAG, agent, logging |
| `mcp/` | MCP server and token script |
| `evals/` | Dataset and runner |
