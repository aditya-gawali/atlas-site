import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

export const MODEL = "gemini-2.5-flash";

export function createGoogleClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY. Add it to your .env file.");
  }

  return new GoogleGenAI({ apiKey });
}
