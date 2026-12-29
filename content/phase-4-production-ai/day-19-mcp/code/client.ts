// A tiny MCP client that tests discovery, execution and access control.
import "dotenv/config";
import assert from "node:assert/strict";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import type { Role } from "./permissions.js";

const overHttp = process.argv.includes("--http");

async function connect(role: Role) {
  const client = new Client({ name: "day-19-client", version: "1.0.0" });
  if (overHttp) {
    const token = process.env[role === "editor" ? "MCP_EDITOR_TOKEN" : "MCP_VIEWER_TOKEN"]!;
    const url = new URL(`http://localhost:${process.env.PORT ?? 3333}/mcp`);
    await client.connect(new StreamableHTTPClientTransport(url, { authProvider: { token: async () => token } }));
  } else {
    await client.connect(new StdioClientTransport({ command: "npx", args: ["tsx", "server.ts"], cwd: import.meta.dirname, env: { MCP_ROLE: role } }));
  }
  return client;
}

// A refused call may come back as isError or as a thrown protocol error. Handle both.
async function call(client: Client, name: string, args: Record<string, unknown> = {}) {
  try {
    const result = await client.callTool({ name, arguments: args });
    const text = result.content.map((block) => (block.type === "text" ? block.text : "")).join("");
    return { ok: !result.isError, text };
  } catch (e) {
    return { ok: false, text: (e as Error).message };
  }
}

const roles: Role[] = overHttp ? [process.env.MCP_CLIENT_ROLE === "editor" ? "editor" : "viewer"] : ["viewer", "editor"];

for (const role of roles) {
  console.log(`\n=== ${role} ===`);
  const client = await connect(role);

  // 1. Discovery
  const names = (await client.listTools()).tools.map((t) => t.name).sort();
  console.log("tools:", names.join(", "));
  assert.equal(names.includes("add_note"), role === "editor");

  // 2. Execution
  const found = await call(client, "search_docs", { query: "hotel" });
  console.log("search:", found.text);
  assert.ok(found.ok && found.text.includes("[travel]"));
  console.log("resource:", (await client.readResource({ uri: "docs://about" })).contents[0]);
  console.log("prompts:", (await client.listPrompts()).prompts.map((p) => p.name).join(", "));

  // 3. Access control and input validation
  const write = await call(client, "add_note", { title: "Lunch", body: "Lunch is at 1 pm." });
  console.log("add_note:", write.ok ? "allowed" : "refused", "-", write.text);
  assert.equal(write.ok, role === "editor");
  const bad = await call(client, "search_docs", { query: "x".repeat(500) });
  console.log("oversized query refused:", !bad.ok);
  assert.equal(bad.ok, false);

  await client.close();
}
console.log("\nAll checks passed.");

// Over HTTP, also prove that a wrong token is rejected.
if (overHttp) {
  const res = await fetch(`http://localhost:${process.env.PORT ?? 3333}/mcp`, { method: "POST", headers: { authorization: "Bearer wrong" } });
  console.log("wrong token status:", res.status);
  assert.equal(res.status, 401);
}
