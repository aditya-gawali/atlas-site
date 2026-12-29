// Day 12 - Graph state and nodes. A node reads the state and returns only what it changes.
import { Annotation, interrupt } from "@langchain/langgraph";
import { writeFileSync } from "node:fs";
import { z } from "zod";
import { model, searchDocs } from "./llm.ts";

export const State = Annotation.Root({
  question: Annotation<string>,
  route: Annotation<"quick" | "research">,
  plan: Annotation<string[]>,
  findings: Annotation<string[]>({ reducer: (old, add) => old.concat(add), default: () => [] }),
  researched: Annotation<number>({ reducer: (_, v) => v, default: () => 0 }),
  draft: Annotation<string>,
  feedback: Annotation<string>,
  revisions: Annotation<number>({ reducer: (_, v) => v, default: () => 0 }),
  decision: Annotation<"approved" | "rejected">,
});
type S = typeof State.State;

export async function triage(s: S) {
  const schema = z.object({ route: z.enum(["quick", "research"]) });
  const { route } = await model.withStructuredOutput(schema).invoke(
    `Is this a greeting or trivial question (quick), or does it need company documents (research)?\n${s.question}`,
  );
  return { route };
}

export const quickAnswer = async (s: S) => ({ draft: (await model.invoke(s.question)).text });

export async function planner(s: S) {
  const schema = z.object({ queries: z.array(z.string()).min(1).max(3) });
  const { queries } = await model.withStructuredOutput(schema).invoke(`Give up to 3 short document search queries for: ${s.question}`);
  return { plan: queries };
}

// One query per visit; the graph loops back until the plan is finished.
export async function researcher(s: S) {
  const query = s.plan[s.researched];
  console.log(`  searching: ${query}`);
  return { findings: searchDocs(query), researched: s.researched + 1 };
}

export async function writer(s: S) {
  const reply = await model.invoke(
    `Write a short report (under 150 words) answering the question using ONLY these notes. Cite file names in brackets. Say what is missing.\n` +
      `Question: ${s.question}\nNotes:\n${[...new Set(s.findings)].join("\n")}\n` +
      (s.feedback ? `Previous draft:\n${s.draft}\nImprove it using this feedback: ${s.feedback}` : ""),
  );
  return { draft: reply.text, revisions: s.revisions + 1 };
}

export async function critic(s: S) {
  const schema = z.object({ pass: z.boolean(), feedback: z.string() });
  const review = await model.withStructuredOutput(schema).invoke(
    `Pass only if the report answers the question and cites files.\nQuestion: ${s.question}\nReport:\n${s.draft}`,
  );
  console.log(`  critic: pass=${review.pass}`);
  return { feedback: review.pass ? "" : review.feedback };
}

// HUMAN APPROVAL: interrupt() pauses the graph. On resume this node runs again from the top,
// so nothing with side effects may come before the interrupt.
export function approval(s: S) {
  const answer = interrupt({ draft: s.draft, ask: 'Type "approve", or write what should change' }) as string;
  return answer.trim().toLowerCase() === "approve"
    ? { decision: "approved" as const }
    : { decision: "rejected" as const, feedback: answer };
}

export function publish(s: S) {
  writeFileSync("report.md", `# ${s.question}\n\n${s.draft}\n`); // the sensitive action
  return {};
}
