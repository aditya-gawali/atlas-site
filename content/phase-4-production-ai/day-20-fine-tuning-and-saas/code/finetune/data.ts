// Shared helpers for reading the JSONL datasets.
import { readFileSync } from "node:fs";

export interface Message { role: "system" | "user" | "assistant"; content: string }
export interface Example { messages: Message[] }
export interface Label { category: string; priority: string }

export const CATEGORIES = ["billing", "bug", "access", "feature", "other"];
export const PRIORITIES = ["low", "medium", "high"];

export const dataPath = (name: string) => new URL(`./data/${name}`, import.meta.url);

// JSONL = one JSON object per line.
export const readJsonl = <T>(path: URL): T[] =>
  readFileSync(path, "utf8").split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line) as T);

// Returns the label only if the text is exactly the JSON shape we asked for.
export function parseLabel(text: string): Label | null {
  try {
    const value = JSON.parse(text.trim()) as Label;
    const ok = Object.keys(value).length === 2 && CATEGORIES.includes(value.category) && PRIORITIES.includes(value.priority);
    return ok ? value : null;
  } catch {
    return null;
  }
}
