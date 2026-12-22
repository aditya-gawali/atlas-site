// Day 10 - Two small helpers every workflow step uses: plain text and validated JSON.
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

if (!process.env.GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY. Add it to your .env file.");
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const FAST = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
export const SMART = process.env.GEMINI_SMART_MODEL ?? "gemini-3.5-flash";

// Thinking tokens count against maxOutputTokens, so keep the cap generous.
export async function ask(system: string, user: string, model = SMART, maxOutputTokens = 2048): Promise<string> {
  const res = await ai.models.generateContent({ model, contents: user, config: { systemInstruction: system, maxOutputTokens } });
  const text = res.text?.trim();
  if (!text) throw new Error(`No text returned (${res.candidates?.[0]?.finishReason})`);
  return text;
}

// Structured output (Day 5): ask for JSON matching a schema, then validate with zod. One retry.
export async function askJson<T>(o: {
  system: string; user: string; name: string;
  schema: object; validator: z.ZodType<T>; model?: string;
}): Promise<T> {
  let problem = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    const res = await ai.models.generateContent({
      model: o.model ?? FAST,
      contents: problem ? `${o.user}\n\nYour last answer was invalid: ${problem}` : o.user,
      config: { systemInstruction: o.system, responseMimeType: "application/json", responseJsonSchema: o.schema, maxOutputTokens: 2048 },
    });
    let data: unknown;
    try { data = JSON.parse(res.text ?? ""); } catch { data = undefined; }
    const parsed = o.validator.safeParse(data);
    if (parsed.success) return parsed.data;
    problem = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
  }
  throw new Error(`Could not get valid ${o.name}: ${problem}`);
}
