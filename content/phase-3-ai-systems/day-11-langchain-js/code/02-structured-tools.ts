// Day 11 - Structured output, a manual tool loop, and the same thing with createAgent.
import { HumanMessage, type BaseMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { createAgent } from "langchain";
import { z } from "zod";
import { chatModel } from "./models.ts";

// 1) STRUCTURED OUTPUT: one zod schema replaces the JSON Schema + validation of Day 5.
const Ticket = z.object({
  category: z.enum(["billing", "bug", "feature_request", "other"]),
  urgency: z.number().int().min(1).max(5),
  summary: z.string(),
});
console.log(await chatModel.withStructuredOutput(Ticket).invoke("I was charged twice! Please fix today."));

// 2) TOOLS: name, description and schema live next to the function.
const orderTotal = tool(
  async ({ customer }) => {
    const totals: Record<string, number> = { priya: 3298, rahul: 11999 };
    return String(totals[customer.toLowerCase()] ?? "no orders found");
  },
  { name: "order_total", description: "Total INR of a customer's orders.", schema: z.object({ customer: z.string() }) },
);

// Manual loop: the same steps as Day 5, with LangChain message objects.
const messages: BaseMessage[] = [new HumanMessage("How much has Priya spent in total?")];
const withTools = chatModel.bindTools([orderTotal]);
for (let turn = 0; turn < 5; turn++) {
  const reply = await withTools.invoke(messages);
  messages.push(reply);
  if (!reply.tool_calls?.length) {
    console.log("\nMANUAL LOOP:", reply.text);
    break;
  }
  for (const call of reply.tool_calls) messages.push(await orderTotal.invoke(call)); // returns a ToolMessage
}

// 3) The framework can run that loop for you.
const agent = createAgent({ model: chatModel, tools: [orderTotal], systemPrompt: "Use tools for order data. Never guess numbers." });
const result = await agent.invoke({ messages: [{ role: "user", content: "Who spent more, Priya or Rahul?" }] }, { recursionLimit: 10 });
console.log("\nAGENT:", result.messages.at(-1)?.text);
