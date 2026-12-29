// Day 12 - Wire the nodes into a graph, then run it with pause and resume.
// Usage: npm start -- "Compare the leave policy and the remote work policy"
import { Command, END, MemorySaver, START, StateGraph } from "@langchain/langgraph";
import readline from "node:readline/promises";
import { approval, critic, planner, publish, quickAnswer, researcher, State, triage, writer } from "./nodes.ts";

const MAX_DRAFTS = 3;

const graph = new StateGraph(State)
  .addNode("triage", triage)
  .addNode("quickAnswer", quickAnswer)
  .addNode("planner", planner)
  .addNode("researcher", researcher)
  .addNode("writer", writer)
  .addNode("critic", critic)
  .addNode("approval", approval)
  .addNode("publish", publish)
  .addEdge(START, "triage")
  .addConditionalEdges("triage", (s) => (s.route === "quick" ? "quickAnswer" : "planner"), ["quickAnswer", "planner"])
  .addEdge("quickAnswer", END)
  .addEdge("planner", "researcher")
  .addConditionalEdges("researcher", (s) => (s.researched < s.plan.length ? "researcher" : "writer"), ["researcher", "writer"]) // loop 1
  .addEdge("writer", "critic")
  .addConditionalEdges("critic", (s) => (s.feedback && s.revisions < MAX_DRAFTS ? "writer" : "approval"), ["writer", "approval"]) // loop 2
  .addConditionalEdges("approval", (s) => (s.decision === "approved" ? "publish" : s.revisions < MAX_DRAFTS ? "writer" : END), ["publish", "writer", END])
  .addEdge("publish", END)
  .compile({ checkpointer: new MemorySaver() }); // saves state after every step

const question = process.argv.slice(2).join(" ") || "What are the rules for working from abroad and for travel expenses?";
const config = { configurable: { thread_id: `run-${Date.now()}` }, recursionLimit: 30 };
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

let result: any = await graph.invoke({ question }, config);
while (result.__interrupt__?.length) {
  const { draft, ask } = result.__interrupt__[0].value;
  console.log(`\n=== DRAFT ===\n${draft}\n`);
  const snapshot = await graph.getState(config);
  console.log(`(paused before: ${snapshot.next.join(", ")})`);
  const answer = await rl.question(`${ask}: `);
  result = await graph.invoke(new Command({ resume: answer }), config);
}
rl.close();

console.log(`\n=== FINAL ===\n${result.draft}`);
console.log(result.decision === "approved" ? "\nSaved to report.md" : "\nNothing was saved.");
