// Day 2 - Reusable prompt template. Same idea as a function with named slots.
import { createGoogleClient, MODEL } from "./google-client";

export interface PromptTemplate {
  role: string;
  task: string;
  constraints: string[];
  format: string;
  examples?: { input: string; output: string }[];
}

/** Fill the template with variable input and return {system, user}. */
export function renderPrompt(t: PromptTemplate, input: string) {
  const system = `${t.role}\n\nRules:\n${t.constraints.map((c) => `- ${c}`).join("\n")}`;

  const examples = (t.examples ?? [])
    .map((e, i) => `<example ${i + 1}>\nInput: ${e.input}\nOutput: ${e.output}\n</example>`)
    .join("\n");

  const user = [
    `Task: ${t.task}`,
    `Output format: ${t.format}`,
    examples && `Examples:\n${examples}`,
    `<input>\n${input}\n</input>`, // delimiters keep data separate from instructions
  ]
    .filter(Boolean)
    .join("\n\n");

  return { system, user };
}

// ---- Demo: reusable "review analyzer" ----
export const reviewAnalyzer: PromptTemplate = {
  role: "You are a senior product analyst.",
  task: "Analyze the customer review.",
  constraints: ["Be concise.", "Do not invent facts.", "Use 'unknown' if unclear."],
  format: 'JSON only: {"sentiment":"positive|negative|mixed","issues":string[],"summary":string}',
  examples: [
    {
      input: "Great screen, battery is poor.",
      output: '{"sentiment":"mixed","issues":["battery"],"summary":"Good screen, weak battery."}',
    },
  ],
};

// Only run the demo when executed directly (not when imported)
if (process.argv[1]?.endsWith("02-prompt-template.ts")) {
  const client = createGoogleClient();
  const { system, user } = renderPrompt(reviewAnalyzer, "Fast delivery but the box was crushed.");
  const r = await client.models.generateContent({
    model: MODEL,
    contents: user,
    config: {
      maxOutputTokens: 300,
      temperature: 0,
      systemInstruction: system,
    },
  });
  console.log(r.text ?? "");
}
