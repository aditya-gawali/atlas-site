# Day 19 — MCP (Model Context Protocol)

🎯 **Goal:** Build an MCP server with three tools, connect clients to it and control who may do what.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file; skim the official architecture page |
| 💻 Code | 2 h | Run `client.ts`, then the HTTP version, then a desktop client |
| 📝 Project + revision | 1 h | Pick which Project 2 tools to expose; flashcards |

---

## 🧠 The big picture in 30 seconds

On [Day 14](../../Phase-3-AI-Systems/Day-14-Knowledge-Research-Agent/notes.md) your tools lived *inside* your app. **MCP** is an open standard for putting tools and data behind a small **server** that any compatible AI app can plug into. Write the integration once, use it everywhere.

> 💡 **Analogy:** USB. Before it, every device needed its own plug. MCP is one plug between AI apps and the things they can use.

![MCP host, clients and servers](images/01-architecture.svg)

*Figure 1 — The three roles.*

---

## 1. What MCP is

**Model Context Protocol (MCP)** is a set of rules for how an AI app and an external program talk: how to ask "what can you do?" and how to say "do this". Messages use **JSON-RPC 2.0** (a simple request/response format in JSON).

| Without MCP | With MCP |
|-------------|----------|
| Each app writes its own GitHub, database and file integrations | One server per system, reused by many apps |
| Tool definitions live in app code | Tools are discovered at run time |

MCP is **not** a model, an agent framework or a replacement for your API. It is the adapter between them.

⚠️ The protocol changes. This pack follows specification `2026-07-28` and TypeScript SDK **v2** (`@modelcontextprotocol/server` and `client`). Many tutorials still use the older v1 package `@modelcontextprotocol/sdk`.

**Why it matters:** your product can offer its data to AI tools your customers already use.

---

## 2. Architecture

- **Host:** the AI application (a desktop chat app, an IDE, your web app). It runs the model and enforces consent.
- **Client:** a connector inside the host. **One client per server.**
- **Server:** a program that offers tools and data.

The host keeps the conversation. A server receives only what is sent to it and cannot see other servers.

In the `2026-07-28` specification the protocol is **stateless**: every request carries its own version and capabilities, and a client may ask `server/discover` what a server supports. Older clients start with an `initialize` handshake instead. The SDK server handles both, and the SDK client uses the older handshake unless you opt in.

| Transport | How | Use for |
|-----------|-----|---------|
| **stdio** | Host starts the server as a child process and talks over standard input/output | Local tools on your machine |
| **Streamable HTTP** | Server runs at a URL | Shared or remote services |

**Why it matters:** the transport decides how you authenticate.

---

## 3. Clients and servers

A **server** declares what it has. A **client** lists it and calls it.

```ts
// server
void serveStdio(() => createServer(role));
// client
await client.connect(new StdioClientTransport({ command: "npx", args: ["tsx", "server.ts"] }));
const { tools } = await client.listTools();
```

The client does not know the tools in advance. That is **discovery**.

⚠️ On stdio, stdout carries the protocol. One stray `console.log` breaks the connection. Log with `console.error`.

**Why it matters:** either side can be replaced without changing the other.

---

## 4. Tools

A **tool** is a function the *model* may ask to run. It has a name, a description and an **input schema** (the shape of its arguments).

```ts
server.registerTool("search_docs",
  { description: "Keyword search in the team documents.",
    inputSchema: z.object({ query: z.string().min(2).max(100) }) },
  async ({ query }) => ({ content: [{ type: "text", text: find(query) }] }));
```

- The SDK validates arguments **before** your function runs.
- Report a failed action with `isError: true` so the model can read the reason and retry.
- **Annotations** such as `readOnlyHint` are hints for the host's UI. They do not enforce anything.
- The description is how the model chooses. Write it like a short manual.

![Tool call sequence](images/02-tool-call-flow.svg)

*Figure 2 — Discovery, approval, execution.*

**Why it matters:** a tool is real code acting on real data.

---

## 5. Resources and prompts

| Primitive | Who decides to use it | Example |
|-----------|----------------------|---------|
| **Tool** | The model | `add_note` |
| **Resource** | The application (or user) | `docs://about`, a file, a database schema |
| **Prompt** | The user | "Answer from documents" in a menu |

A **resource** is read-only data identified by a URI (an address). A **prompt** is a reusable message template with arguments.

```ts
server.registerResource("about", "docs://about", { mimeType: "text/plain" },
  async (uri) => ({ contents: [{ uri: uri.href, text: "Demo data only." }] }));
```

Not every host shows all three. Tools have the widest support.

**Why it matters:** putting everything into tools lets the model decide things the user or app should decide.

---

## 6. Building a simple server

1. Create an `McpServer` with a name and version.
2. Register tools, resources and prompts.
3. Serve it over a transport.

```ts
const server = new McpServer({ name: "team-knowledge", version: "1.0.0" });
// registerTool(...), registerResource(...), registerPrompt(...)
```

Wrap these in a `createServer(role)` **factory** (a function that builds a fresh server). The same factory serves stdio and HTTP.

Design tips:
- Few, clear tools beat many overlapping ones.
- Return short, useful text. Huge results fill the context window.
- Validate lengths and limits in the schema.

**Why it matters:** a good server is boring: small, predictable and safe to call with bad input.

---

## 7. Connecting a client

**Your own TypeScript client** ([`code/client.ts`](code/client.ts)):

```ts
const client = new Client({ name: "day-19-client", version: "1.0.0" });
await client.connect(transport);
await client.listTools();
await client.callTool({ name: "search_docs", arguments: { query: "hotel" } });
```

**A desktop client** reads a config file and starts your server for you:

```json
{ "mcpServers": { "team-knowledge": {
  "command": "node",
  "args": ["C:\\path\\to\\code\\node_modules\\tsx\\dist\\cli.mjs", "C:\\path\\to\\code\\server.ts"],
  "env": { "MCP_ROLE": "viewer" } } } }
```

Full steps and file locations are in the [code README](code/README.md).

**Why it matters:** if it works in a client you did not write, you really implemented the standard.

---

## 8. Authentication and permission boundaries

**Authentication** asks *who are you?* **Authorization** asks *what may you do?*

![Permission layers](images/03-permission-layers.svg)

*Figure 3 — Several independent checks.*

| Transport | Identity comes from |
|-----------|--------------------|
| stdio | The person who configured the host (environment variables) |
| HTTP | A token on every request: `Authorization: Bearer ...` |

For real remote servers MCP uses **OAuth** (a standard where an identity provider issues limited, expiring tokens). The server *verifies* tokens; it should check the signature, expiry, **audience** (was this token meant for me?) and **scopes** (which permissions it grants). Today's static tokens are a learning shortcut.

Rules:
- Default to the lowest role.
- Do not even list tools a caller may not use.
- Never pass the client's token on to another API.
- Treat tool results as untrusted text: a document can contain **prompt injection** ([Day 15](../Day-15-AI-Security-and-Guardrails/notes.md)).
- Only install servers you trust. A local server runs with your user account's rights.

**Why it matters:** MCP standardises the connection, not the safety. Safety is your code.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| Host / client / server | App / connector / provider |
| stdio / Streamable HTTP | Local process / network transport |
| Tool / resource / prompt | Model-run action / readable data / user template |
| `tools/list`, `tools/call` | Discover / execute |
| `server/discover` | Ask supported versions and capabilities |
| Capability | A feature one side says it supports |
| Scope | A named permission in a token |
| Inspector | Official tool for testing a server by hand |

---

## ⚠️ Common mistakes & gotchas

1. `console.log` in a stdio server.
2. Relative paths in a desktop client config.
3. Mixing v1 (`@modelcontextprotocol/sdk`) examples with v2 packages.
4. Trusting `readOnlyHint` as protection.
5. A token check without expiry or audience.
6. One server with 40 tools: the model picks badly.
7. Exposing a localhost HTTP server to the network.

---

## 💻 Hands-on task

Create a server with 2–3 tools, connect a client, test it and add access control.

**Steps**
1. Set up from [`code/README.md`](code/README.md).
2. Read [`permissions.ts`](code/permissions.ts) and [`createServer.ts`](code/createServer.ts).
3. `npm run client`: watch the viewer lose `add_note` and the editor gain it.
4. Run the Inspector and send a one-letter query. Read the validation error.
5. Run the HTTP version and see the wrong token get `401`.
6. Add the server to a desktop client and ask a question.

**Expected shape**

```text
=== viewer ===
tools: list_docs, search_docs
add_note: refused - ...
=== editor ===
tools: add_note, list_docs, search_docs
add_note: allowed - Saved as note-4
All checks passed.
```

Audit lines also appear (from stderr).

**Stretch goals**
- ⭐ Add a `delete_note` tool for a new `admin` role.
- ⭐ Connect the tools to your Project 2 search instead of the demo array.
- ⭐ Call the MCP tools from your Gemini agent (check your SDK's MCP support).

---

## 🔗 Project connection

The [final project](../Day-21-Production-AI-SaaS/notes.md) asks for MCP integration. Plan two read-only tools first (`search_documents`, `list_documents`), filtered by the caller's organisation using the ideas from [Day 20](../Day-20-Fine-Tuning-and-SaaS/notes.md).

---

## ✅ Revision checklist

- [ ] I can name the host, client and server in my setup.
- [ ] I know when to use a tool, a resource or a prompt.
- [ ] I know why stdout is off limits on stdio.
- [ ] I can add a server to a desktop client.
- [ ] I can list three permission layers.

**🗣️ Explain it to a friend:** *"Why is MCP like a USB port for AI apps, and what does the port not protect you from?"*

---

## 📚 Further reading

- Model Context Protocol specification and docs: modelcontextprotocol.io.
- MCP TypeScript SDK: github.com/modelcontextprotocol/typescript-sdk.
- MCP security best practices (in the official docs).
