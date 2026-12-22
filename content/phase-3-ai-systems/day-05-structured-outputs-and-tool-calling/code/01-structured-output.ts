// Day 5 - Structured output: make the model answer in YOUR JSON shape, then validate it.
// Gemini has a JSON output mode: responseMimeType + responseJsonSchema.
import type { Content } from "@google/genai";
import { z } from "zod";
import { createGoogleClient, MODEL } from "./gemini.ts";

const ai = createGoogleClient();

// 1) The shape we want back (zod = our validator).
const Ticket = z.object({
  category: z.enum(["billing", "bug", "feature_request", "other"]),
  urgency: z.number().int().min(1).max(5),
  summary: z.string().max(120),
  needs_human: z.boolean(),
});

// 2) The same shape as JSON Schema (what the model sees).
const ticketSchema = {
  type: "object",
  properties: {
    category: { type: "string", enum: ["billing", "bug", "feature_request", "other"] },
    urgency: { type: "integer", description: "1 = low, 5 = critical" },
    summary: { type: "string", description: "One sentence, max 120 characters" },
    needs_human: { type: "boolean" },
  },
  required: ["category", "urgency", "summary", "needs_human"],
};

async function classify(message: string) {
  const contents: Content[] = [{ role: "user", parts: [{ text: `Classify this message:\n\n${message}` }] }];

  for (let attempt = 1; attempt <= 2; attempt++) {
    const res = await ai.models.generateContent({
      model: MODEL,
      contents,
      config: { responseMimeType: "application/json", responseJsonSchema: ticketSchema, maxOutputTokens: 1024 },
    });
    const raw = res.text ?? "";

    let data: unknown;
    try { data = JSON.parse(raw); } catch { data = undefined; }
    const parsed = Ticket.safeParse(data); // still validate: the schema guides, you verify
    if (parsed.success) return parsed.data;

    console.log(`attempt ${attempt} invalid:`, parsed.error.issues.map((i) => i.message).join("; "));
    contents.push({ role: "model", parts: [{ text: raw || "(empty)" }] });
    contents.push({ role: "user", parts: [{ text: `Invalid: ${parsed.error.message}. Try again.` }] });
  }
  throw new Error("Could not get valid structured output after 2 attempts");
}

console.log(await classify("I was charged twice for my subscription and nobody is replying!! Please fix today."));
// TRY: add a field such as "language" to BOTH the zod schema and the JSON Schema.
