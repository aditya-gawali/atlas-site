// Access control in one place: who may use which tool.
export type Role = "viewer" | "editor";
export type ToolName = "list_docs" | "search_docs" | "add_note";

const ALLOWED: Record<Role, ToolName[]> = {
  viewer: ["list_docs", "search_docs"],
  editor: ["list_docs", "search_docs", "add_note"],
};

export const can = (role: Role, tool: ToolName) => ALLOWED[role].includes(tool);

// Least privilege: anything unknown or missing becomes "viewer".
export const parseRole = (value: string | undefined): Role => (value === "editor" ? "editor" : "viewer");

export const roleFromScopes = (scopes: string[] = []): Role => (scopes.includes("docs:write") ? "editor" : "viewer");

// Audit log goes to stderr: on stdio, stdout belongs to the protocol.
// Log who did what, never the arguments (they may contain private text).
export const audit = (role: Role, action: string, ok: boolean) =>
  console.error(JSON.stringify({ at: new Date().toISOString(), role, action, ok }));
