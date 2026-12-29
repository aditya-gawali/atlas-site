// SERVER: structured generation. Returns a typed object instead of free text.
import { generateText, Output } from "ai";
import { z } from "zod";
import { model } from "@/lib/ai";

export async function POST(req: Request) {
  const { transcript } = await req.json();
  const { output } = await generateText({
    model,
    output: Output.object({ schema: z.object({ title: z.string(), topics: z.array(z.string()), openQuestions: z.array(z.string()) }) }),
    prompt: `Summarise this conversation:\n${String(transcript).slice(0, 8000)}`,
  });
  return Response.json(output);
}
