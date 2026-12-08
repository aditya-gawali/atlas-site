// Day 2 - Same task, five prompting styles. Compare quality AND cost.
// TASK: turn a messy customer review into structured insight.
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();
const MODEL = "claude-haiku-5-5";

const REVIEW =
  "Bought these earbuds for the gym. Sound is amazing but the left one stopped " +
  "charging after 2 weeks and support took 9 days to reply. Maybe I got unlucky?";

type Variant = { name: string; system?: string; user: string };

const variants: Variant[] = [
  {
    name: "1. Zero-shot (bare)",
    user: `Analyze this review: ${REVIEW}`,
  },
  {
    name: "2. Zero-shot + clear instruction",
    user: `Give the overall sentiment (positive/negative/mixed) and list the product issues in bullet points.\n\nReview: ${REVIEW}`,
  },
  {
    name: "3. Role + constraints",
    system: "You are a senior product analyst. Be concise and never invent facts.",
    user: `Review: ${REVIEW}\n\nReturn: sentiment (one word), max 3 issues, one-sentence summary.`,
  },
  {
    name: "4. Few-shot",
    user: `Convert reviews to JSON.

Review: "Great screen, battery is poor."
JSON: {"sentiment":"mixed","issues":["battery"],"summary":"Good screen but weak battery."}

Review: "Perfect, would buy again!"
JSON: {"sentiment":"positive","issues":[],"summary":"Fully satisfied customer."}

Review: "${REVIEW}"
JSON:`,
  },
  {
    name: "5. Structured + step-by-step",
    system: "You are a senior product analyst.",
    user: `<review>${REVIEW}</review>

First think step by step inside <thinking> tags (list positives, negatives, tone).
Then output ONLY valid JSON inside <answer> tags with keys:
sentiment ("positive"|"negative"|"mixed"), issues (string[]), summary (string, max 20 words).`,
  },
];

for (const v of variants) {
  const r = await client.messages.create({
    model: MODEL,
    max_tokens: 500,
    temperature: 0,
    ...(v.system ? { system: v.system } : {}),
    messages: [{ role: "user", content: v.user }],
  });
  const block = r.content[0];
  console.log(`\n==== ${v.name} ====`);
  console.log(block.type === "text" ? block.text.trim() : "");
  console.log(`[tokens in=${r.usage.input_tokens} out=${r.usage.output_tokens}]`);
}
// NEXT: score each output in notes.md (accuracy / format / completeness / tokens).
