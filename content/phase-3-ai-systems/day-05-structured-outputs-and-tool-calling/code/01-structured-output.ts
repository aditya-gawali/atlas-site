// Day 5 - Structured output: force the model to answer in YOUR JSON shape, then validate it.
// Technique: define one "tool" whose input_schema is the shape you want and force it with tool_choice.
// (Some providers also have a dedicated JSON-schema output mode - check the provider docs.)
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const client = new Anthropic();

// 1) The shape we want back (zod = our validator).
const Ticket = z.object({
  category: z.enum(["billing", "bug", "feature_request", "other"]),
  urgency: z.number().int().min(1).max(5),
  summary: z.string().max(120),
  needs_human: z.boolean(),
});

// 2) The same shape as JSON Schema (what the model sees).
const extractTool: Anthropic.Tool = {
  name: "record_ticket",
  description: "Record the structured classification of a customer support message.",
  input_schema: {
    type: "object",
    properties: {
      category: { type: "string", enum: ["billing", "bug", "feature_request", "other"] },
      urgency: { type: "integer", description: "1 = low, 5 = critical" },
      summary: { type: "string", description: "One sentence, max 120 characters" },
      needs_human: { type: "boolean" },
    },
    required: ["category", "urgency", "summary", "needs_human"],
  },
};

async function classify(message: string) {
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: `Classify this message:\n\n${message}` }];

  for (let attempt = 1; attempt <= 2; attempt++) {
    const res = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 300,
      tools: [extractTool],
      tool_choice: { type: "tool", name: "record_ticket" }, // MUST call this tool = guaranteed JSON-shaped output
      messages,
    });
    const block = res.content.find((b) => b.type === "tool_use");
    if (!block || block.type !== "tool_use") throw new Error("Model did not return a tool call");

    const parsed = Ticket.safeParse(block.input); // still validate: the schema guides, it doesn't guarantee
    if (parsed.success) return parsed.data;

    console.log(`attempt ${attempt} invalid:`, parsed.error.issues.map((i) => i.message).join("; "));
    messages.push({ role: "assistant", content: res.content });
    messages.push({ role: "user", content: [{ type: "tool_result", tool_use_id: block.id, is_error: true, content: `Invalid: ${parsed.error.message}. Try again.` }] });
  }
  throw new Error("Could not get valid structured output after 2 attempts");
}

console.log(await classify("I was charged twice for my subscription and nobody is replying!! Please fix today."));
// TRY: add a field such as "language" to BOTH the zod schema and the JSON Schema.
