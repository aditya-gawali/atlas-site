// The MCP server: 3 tools, 1 resource, 1 prompt. Built per caller, so each role sees only its tools.
import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { audit, can, type Role } from "./permissions.js";

// Stand-in for your database. Swap in the Project 2 search later.
const docs = [
  { id: "leave", title: "Leave policy", text: "Employees get 20 days of paid leave per year." },
  { id: "travel", title: "Travel policy", text: "Hotel costs are reimbursed up to 120 USD per night." },
  { id: "security", title: "Security basics", text: "Never share passwords. Report phishing to IT." },
];

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] });

export function createServer(role: Role): McpServer {
  const server = new McpServer({ name: "team-knowledge", version: "1.0.0" });

  if (can(role, "list_docs")) {
    server.registerTool(
      "list_docs",
      { description: "List the available documents (id and title).", inputSchema: z.object({}), annotations: { readOnlyHint: true } },
      async () => {
        audit(role, "list_docs", true);
        return text(docs.map((d) => `${d.id}: ${d.title}`).join("\n"));
      },
    );
  }

  if (can(role, "search_docs")) {
    server.registerTool(
      "search_docs",
      {
        description: "Keyword search in the team documents.",
        inputSchema: z.object({ query: z.string().min(2).max(100).describe("Words to look for") }),
        annotations: { readOnlyHint: true },
      },
      async ({ query }) => {
        const words = query.toLowerCase().split(/\s+/);
        const hits = docs.filter((d) => words.some((w) => `${d.title} ${d.text}`.toLowerCase().includes(w)));
        audit(role, "search_docs", true);
        return text(hits.map((d) => `[${d.id}] ${d.text}`).join("\n") || "No matches.");
      },
    );
  }

  if (can(role, "add_note")) {
    server.registerTool(
      "add_note",
      {
        description: "Add a short note to the documents. Changes data.",
        inputSchema: z.object({ title: z.string().min(1).max(80), body: z.string().min(1).max(500) }),
        annotations: { readOnlyHint: false, destructiveHint: false },
      },
      async ({ title, body }) => {
        if (docs.length >= 50) {
          audit(role, "add_note", false);
          return { ...text("Note limit reached."), isError: true };
        }
        const id = `note-${docs.length + 1}`;
        docs.push({ id, title, text: body });
        audit(role, "add_note", true);
        return text(`Saved as ${id}`);
      },
    );
  }

  // Resource: read-only context the application can attach.
  server.registerResource("about", "docs://about", { title: "About these documents", mimeType: "text/plain" }, async (uri) => ({
    contents: [{ uri: uri.href, text: "Internal team policies. Demo data only." }],
  }));

  // Prompt: a reusable template the user picks.
  server.registerPrompt(
    "answer_from_docs",
    { title: "Answer from documents", argsSchema: z.object({ question: z.string() }) },
    ({ question }) => ({
      messages: [{ role: "user" as const, content: { type: "text" as const, text: `Use search_docs, then answer and cite ids.\nQuestion: ${question}` } }],
    }),
  );

  return server;
}
