// Local (stdio) server: the host starts this file as a child process.
// Never use console.log here: stdout carries the JSON-RPC messages.
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./createServer.js";
import { parseRole } from "./permissions.js";

// The person who configures the host picks the role. The model cannot change it.
const role = parseRole(process.env.MCP_ROLE);

void serveStdio(() => createServer(role));
console.error(`team-knowledge MCP server on stdio (role: ${role})`);
