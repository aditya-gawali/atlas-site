// Day 6 - Three tools for the agent: list_files, read_file (sandboxed to ./workspace) and calculator.
import type { FunctionDeclaration } from "@google/genai";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import { z } from "zod";

const WORKSPACE = resolve(import.meta.dirname, "workspace");

// SAFETY: the model must never escape the workspace folder (e.g. "../../secrets.txt").
function safePath(p: string): string {
  const full = resolve(WORKSPACE, p);
  if (full !== WORKSPACE && !full.startsWith(WORKSPACE + sep)) throw new Error("Path is outside the workspace");
  return full;
}

// Safe arithmetic (no eval): + - * / and parentheses.
function calculate(expr: string): number {
  const tokens = expr.match(/\d+\.?\d*|[()+\-*/]/g);
  if (!tokens || tokens.join("") !== expr.replace(/\s+/g, "")) throw new Error(`Unsupported characters in "${expr}"`);
  let i = 0;
  const primary = (): number => {
    const t = tokens[i++];
    if (t === "(") { const v = sum(); if (tokens[i++] !== ")") throw new Error("Missing )"); return v; }
    if (t === "-") return -primary();
    if (t === undefined || Number.isNaN(Number(t))) throw new Error(`Unexpected token: ${t}`);
    return Number(t);
  };
  const product = (): number => {
    let v = primary();
    while (tokens[i] === "*" || tokens[i] === "/") {
      const op = tokens[i++]; const r = primary();
      if (op === "/" && r === 0) throw new Error("Division by zero");
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const sum = (): number => {
    let v = product();
    while (tokens[i] === "+" || tokens[i] === "-") { const op = tokens[i++]; const r = product(); v = op === "+" ? v + r : v - r; }
    return v;
  };
  const result = sum();
  if (i < tokens.length) throw new Error(`Unexpected token: ${tokens[i]}`);
  return result;
}

const registry = {
  list_files: {
    description: "List the files and folders inside a directory of the workspace. Use '.' for the top folder. Use this first when you don't know the file names.",
    input_schema: { type: "object" as const, properties: { dir: { type: "string", description: "Directory relative to the workspace, e.g. '.'" } }, required: ["dir"] },
    validator: z.object({ dir: z.string() }),
    run: (a: { dir: string }) => readdirSync(safePath(a.dir)).map((n) => (statSync(safePath(`${a.dir}/${n}`)).isDirectory() ? `${n}/` : n)),
  },
  read_file: {
    description: "Read a UTF-8 text file from the workspace (first 4000 characters). Use list_files first if you are unsure of the name.",
    input_schema: { type: "object" as const, properties: { path: { type: "string", description: "File path relative to the workspace, e.g. 'expenses.txt'" } }, required: ["path"] },
    validator: z.object({ path: z.string().min(1) }),
    run: (a: { path: string }) => readFileSync(safePath(a.path), "utf8").slice(0, 4000),
  },
  calculator: {
    description: "Evaluate an arithmetic expression with + - * / and parentheses. ALWAYS use this for maths: never add numbers yourself.",
    input_schema: { type: "object" as const, properties: { expression: { type: "string", description: "e.g. (15000 + 8500) / 28700 * 100" } }, required: ["expression"] },
    validator: z.object({ expression: z.string().min(1) }),
    run: (a: { expression: string }) => ({ result: calculate(a.expression) }),
  },
};

export const toolDefs: FunctionDeclaration[] = Object.entries(registry).map(([name, t]) => ({
  name, description: t.description, parametersJsonSchema: t.input_schema,
}));

// Never throws: every failure becomes an is_error result the agent can read and react to.
export async function executeTool(name: string, input: unknown): Promise<{ content: string; is_error: boolean }> {
  const tool = registry[name as keyof typeof registry];
  if (!tool) return { content: `Unknown tool "${name}". Available: ${Object.keys(registry).join(", ")}`, is_error: true };
  const parsed = tool.validator.safeParse(input);
  if (!parsed.success) return { content: `Invalid arguments: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`, is_error: true };
  try {
    return { content: JSON.stringify(await (tool.run as (a: unknown) => unknown)(parsed.data)), is_error: false };
  } catch (e) {
    return { content: `Tool failed: ${(e as Error).message}`, is_error: true };
  }
}
