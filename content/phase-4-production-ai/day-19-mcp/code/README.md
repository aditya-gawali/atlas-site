# Day 19 code — an MCP server with access control

Needs Node 22+. No LLM API key is needed.

```bash
npm install
npm run client        # starts server.ts itself, tests viewer then editor
```

| File | Job |
|------|-----|
| `permissions.ts` | Which role may use which tool; audit log |
| `createServer.ts` | 3 tools, 1 resource, 1 prompt |
| `server.ts` | stdio entry point (for desktop apps) |
| `http.ts` | HTTP entry point with bearer tokens |
| `client.ts` | Discovery, execution and permission tests |

## HTTP with tokens

```bash
cp .env.example .env   # then put two random tokens in it
npm run http           # terminal 1
npm run client:http    # terminal 2
```

Set `MCP_CLIENT_ROLE=editor` in `.env` to test the editor token.

## Inspect it by hand

```bash
npx @modelcontextprotocol/inspector npx tsx server.ts
```

This downloads the official MCP Inspector the first time.

## Add it to a desktop client

Claude Desktop: **Settings → Developer → Edit Config**, which opens `claude_desktop_config.json`:

- Windows: `%APPDATA%\Claude\claude_desktop_config.json`
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`

A desktop app does not start in your project folder, so use **absolute paths**:

```json
{
  "mcpServers": {
    "team-knowledge": {
      "command": "node",
      "args": [
        "C:\\path\\to\\code\\node_modules\\tsx\\dist\\cli.mjs",
        "C:\\path\\to\\code\\server.ts"
      ],
      "env": { "MCP_ROLE": "viewer" }
    }
  }
}
```

Quit the app completely and reopen it. Ask: *"What is the hotel limit in our team documents?"*
If it fails, look in `%APPDATA%\Claude\logs` (macOS: `~/Library/Logs/Claude`).

Cursor uses the same `mcpServers` shape in `.cursor/mcp.json`. VS Code uses `.vscode/mcp.json` with a `servers` key and `"type": "stdio"`.

## ⚠️ Notes

- Do not add `console.log` or a library that prints at startup to the stdio server.
- The HTTP server listens on `127.0.0.1` only. Do not expose it to a network with static tokens.
- Notes are kept in memory and vanish on restart.
