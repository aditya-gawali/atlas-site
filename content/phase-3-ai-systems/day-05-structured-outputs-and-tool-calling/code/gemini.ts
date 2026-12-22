// Shared Gemini client. dotenv loads GEMINI_API_KEY from the .env file in this folder.
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

export const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

export function createGoogleClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY. Add it to your .env file.");
  return new GoogleGenAI({ apiKey });
}
