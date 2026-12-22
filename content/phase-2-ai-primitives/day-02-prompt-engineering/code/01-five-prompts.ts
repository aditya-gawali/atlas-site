// Day 2 - Same task, five prompting styles. Compare quality AND cost.
// TASK: turn a messy customer review into structured insight.
import { createGoogleClient, MODEL } from "./google-client";

const client = createGoogleClient();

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
  const r = await client.models.generateContent({
    model: MODEL,
    contents: v.user,
    config: {
      maxOutputTokens: 500,
      temperature: 0,
      ...(v.system ? { systemInstruction: v.system } : {}),
    },
  });
  console.log(`\n==== ${v.name} ====`);
  console.log(r.text?.trim() ?? "");
  console.log(
    `[tokens in=${r.usageMetadata?.promptTokenCount ?? 0} out=${r.usageMetadata?.candidatesTokenCount ?? 0}]`,
  );
}
// NEXT: score each output in notes.md (accuracy / format / completeness / tokens).
