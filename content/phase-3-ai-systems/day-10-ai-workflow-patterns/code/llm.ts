// Day 10 - Two small helpers every workflow step uses: plain text and validated JSON.
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY
export const FAST = "claude-haiku-5-5";
export const SMART = "claude-sonnet-5-5";

export async function ask(system: string, user: string, model = SMART, maxTokens = 600): Promise<string> {
  const res = await client.messages.create({ model, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] });
  return res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
}

// Structured output (Day 5): force a tool call, then validate with zod. One retry.
export async function askJson<T>(o: {
  system: string; user: string; name: string;
  schema: Anthropic.Tool.InputSchema; validator: z.ZodType<T>; model?: string;
}): Promise<T> {
  let problem = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    const res = await client.messages.create({
      model: o.model ?? FAST, max_tokens: 800, system: o.system,
      tools: [{ name: o.name, description: "Record the result.", input_schema: o.schema }],
      tool_choice: { type: "tool", name: o.name },
      messages: [{ role: "user", content: problem ? `${o.user}\n\nYour last answer was invalid: ${problem}` : o.user }],
    });
    const block = res.content.find((b) => b.type === "tool_use");
    const parsed = o.validator.safeParse(block?.type === "tool_use" ? block.input : undefined);
    if (parsed.success) return parsed.data;
    problem = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
  }
  throw new Error(`Could not get valid ${o.name}: ${problem}`);
}
