// Day 10 - Plan-and-execute: the model writes a plan first, code checks it, then runs it.
// Usage: npx tsx plan-execute.ts "Give me a summary of my orders A100 and A101"
import { z } from "zod";
import { getCustomer, getOrder, getShipment } from "./data.ts";
import { ask, askJson, SMART } from "./llm.ts";

const goal = process.argv.slice(2).join(" ") || "Summarise orders A100 and A101 and tell me which one has not arrived.";
const customerId = "c1";
const ACTIONS = ["get_order", "get_shipment", "get_customer"] as const; // read-only allowlist

// 1) PLAN
const plan = await askJson({
  system: "Make the shortest plan to meet the goal using only the allowed actions. get_order and get_shipment need order_id.",
  user: goal, name: "plan", model: SMART,
  schema: {
    type: "object",
    properties: { steps: { type: "array", items: { type: "object", properties: { action: { type: "string", enum: [...ACTIONS] }, order_id: { type: "string" } }, required: ["action"] } } },
    required: ["steps"],
  },
  validator: z.object({ steps: z.array(z.object({ action: z.enum(ACTIONS), order_id: z.string().optional() })).min(1).max(6) }),
});
console.log("PLAN:");
plan.steps.forEach((s, i) => console.log(`  ${i + 1}. ${s.action}${s.order_id ? ` ${s.order_id}` : ""}`));

// 2) EXECUTE (these steps are independent reads, so run them together)
const run = async (s: (typeof plan.steps)[number]) => {
  if (s.action === "get_customer") return getCustomer(customerId);
  if (!s.order_id) throw new Error(`${s.action} needs order_id`);
  const order = await getOrder(s.order_id, customerId); // ownership check also guards get_shipment
  return s.action === "get_order" ? order : getShipment(s.order_id);
};
const results = await Promise.allSettled(plan.steps.map(run));
const observations = results.map((r, i) => ({ step: plan.steps[i], result: r.status === "fulfilled" ? r.value : `ERROR: ${r.reason.message}` }));
console.log("\nOBSERVATIONS:", JSON.stringify(observations, null, 2));

// 3) SYNTHESISE
console.log("\nANSWER:\n" + (await ask("Answer the goal using only the observations. Say what is missing if a step failed.", `Goal: ${goal}\n\nObservations: ${JSON.stringify(observations)}`)));

// TRY: add a re-planning step: if any result is an ERROR, ask for a new plan once.
