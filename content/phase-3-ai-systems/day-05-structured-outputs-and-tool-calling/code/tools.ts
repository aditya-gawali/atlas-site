// Day 5 - Tool registry: definitions (what the MODEL sees) + validation (what YOU enforce) + code.
import type { FunctionDeclaration } from "@google/genai";
import { z } from "zod";

// ---------- 1) Calculator (safe: no eval) ----------
function calculate(expr: string): number {
  const tokens = expr.match(/\d+\.?\d*|[()+\-*/]/g);
  if (!tokens || tokens.join("") !== expr.replace(/\s+/g, "")) throw new Error(`Unsupported characters in "${expr}"`);
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];
  const primary = (): number => {
    const t = next();
    if (t === "(") { const v = sum(); if (next() !== ")") throw new Error("Missing )"); return v; }
    if (t === "-") return -primary();
    if (t === undefined || Number.isNaN(Number(t))) throw new Error(`Unexpected token: ${t}`);
    return Number(t);
  };
  const product = (): number => {
    let v = primary();
    while (peek() === "*" || peek() === "/") {
      const op = next(); const r = primary();
      if (op === "/" && r === 0) throw new Error("Division by zero");
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const sum = (): number => {
    let v = product();
    while (peek() === "+" || peek() === "-") { const op = next(); const r = product(); v = op === "+" ? v + r : v - r; }
    return v;
  };
  const result = sum();
  if (i < tokens.length) throw new Error(`Unexpected token: ${peek()}`);
  return result;
}

// ---------- 2) "Database" (in-memory orders table; swap for SQLite in the stretch goals) ----------
const ORDERS = [
  { id: 1001, customer: "Priya", product: "Keyboard", amount: 2499, status: "shipped" },
  { id: 1002, customer: "Rahul", product: "Monitor", amount: 11999, status: "pending" },
  { id: 1003, customer: "Priya", product: "Mouse", amount: 799, status: "delivered" },
  { id: 1004, customer: "Meera", product: "Laptop", amount: 58999, status: "pending" },
];

// ---------- 3) Weather via Open-Meteo (free, no API key) ----------
async function getWeather(city: string) {
  const geo = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`)).json();
  const place = geo.results?.[0];
  if (!place) throw new Error(`City not found: ${city}`);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,wind_speed_10m`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Weather API returned HTTP ${res.status}`);
  const { current } = await res.json();
  return { city: place.name, country: place.country, temperature_c: current.temperature_2m, wind_kmh: current.wind_speed_10m };
}

// ---------- Registry: JSON Schema for the model + zod schema for us + the function ----------
const registry = {
  get_weather: {
    description: "Get the current weather for a city. Use when the user asks about weather or temperature. Returns temperature in Celsius and wind speed in km/h.",
    input_schema: { type: "object" as const, properties: { city: { type: "string", description: "City name, e.g. Pune" } }, required: ["city"] },
    validator: z.object({ city: z.string().min(1) }),
    run: (a: { city: string }) => getWeather(a.city),
  },
  calculator: {
    description: "Evaluate an arithmetic expression with + - * / and parentheses. ALWAYS use this for maths instead of calculating yourself.",
    input_schema: { type: "object" as const, properties: { expression: { type: "string", description: "e.g. (2499 + 799) * 1.18" } }, required: ["expression"] },
    validator: z.object({ expression: z.string().min(1) }),
    run: (a: { expression: string }) => ({ result: calculate(a.expression) }),
  },
  query_orders: {
    description: "Search the orders database. All filters are optional and combined with AND. Returns matching orders (id, customer, product, amount in INR, status).",
    input_schema: {
      type: "object" as const,
      properties: {
        customer: { type: "string", description: "Exact customer name" },
        status: { type: "string", enum: ["pending", "shipped", "delivered"] },
        min_amount: { type: "number", description: "Only orders with amount >= this (INR)" },
        limit: { type: "integer", description: "Max rows to return (default 5)" },
      },
    },
    validator: z.object({
      customer: z.string().optional(),
      status: z.enum(["pending", "shipped", "delivered"]).optional(),
      min_amount: z.number().optional(),
      limit: z.number().int().positive().max(20).default(5),
    }),
    run: (a: { customer?: string; status?: string; min_amount?: number; limit: number }) =>
      ORDERS.filter((o) => (!a.customer || o.customer === a.customer) && (!a.status || o.status === a.status) && o.amount >= (a.min_amount ?? 0)).slice(0, a.limit),
  },
};

// What we send to the API.
export const toolDefs: FunctionDeclaration[] = Object.entries(registry).map(([name, t]) => ({
  name, description: t.description, parametersJsonSchema: t.input_schema,
}));

// Run one tool call safely. NEVER throws: failures become { is_error: true } results the model can react to.
export async function executeTool(name: string, input: unknown): Promise<{ content: string; is_error: boolean }> {
  const tool = registry[name as keyof typeof registry];
  if (!tool) return { content: `Unknown tool "${name}". Available: ${Object.keys(registry).join(", ")}`, is_error: true };

  const parsed = tool.validator.safeParse(input); // 1) validate the model's arguments
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
    return { content: `Invalid arguments: ${problems}`, is_error: true };
  }
  try {
    const out = await (tool.run as (a: unknown) => unknown)(parsed.data); // 2) run it
    return { content: JSON.stringify(out), is_error: false };
  } catch (e) {
    return { content: `Tool failed: ${(e as Error).message}`, is_error: true }; // 3) report errors
  }
}
