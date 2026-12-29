// SERVER ONLY. Next.js loads .env itself, so no dotenv import is needed here.
import { createGoogle } from "@ai-sdk/google";

const google = createGoogle({ apiKey: process.env.GEMINI_API_KEY });
export const model = google(process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite");
