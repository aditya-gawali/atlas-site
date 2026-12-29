// Day 15 - The only file that knows we use Gemini (same idea as Project 2's lib/ai.ts).
import "dotenv/config";
import { createGoogle } from "@ai-sdk/google";

const google = createGoogle({ apiKey: process.env.GEMINI_API_KEY });
export const model = google(process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite");
