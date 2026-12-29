// Day 17 - Paths, models and the dataset loader shared by every script.
import "dotenv/config";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const here = import.meta.dirname;
export const PROJECT_DIR = resolve(here, "../../../Phase-3-AI-Systems/Day-14-Knowledge-Research-Agent/project");
export const DOCS_DIR = resolve(here, "../../../Phase-3-AI-Systems/Day-08-RAG-Fundamentals/code/docs");
export const RESULTS_DIR = resolve(here, "results");

export const CANDIDATES = (process.env.CANDIDATE_MODELS ?? "gemini-3.5-flash-lite,gemini-3.8-flash").split(",");
// Keep the judge different from the models being judged: models can favour their own style.
export const JUDGE_MODEL = process.env.JUDGE_MODEL ?? "gemini-3.6-flash";
export const DELAY_MS = Number(process.env.EVAL_DELAY_MS ?? 1000);

// USD per 1M tokens. Fill in from the provider's pricing page; null = cost not shown.
export const PRICING: Record<string, { input: number; output: number } | null> = {
  "gemini-3.5-flash-lite": null,
  "gemini-3.8-flash": null,
};

export interface Case {
  id: string;
  category: string;
  question: string;
  expected: string;
  mustInclude: string[]; // cheap code check, no model needed
  evidence: string[]; // exact phrases from the documents that hold the answer
  answerable: boolean;
}

export const loadDataset = (): Case[] =>
  readFileSync(resolve(here, "dataset.jsonl"), "utf8")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line) as Case);

// Compare text without being tripped up by line breaks, case or "8,000" vs "8000".
export const normalise = (s: string) => s.replace(/(\d),(?=\d{3})/g, "$1").replace(/\s+/g, " ").toLowerCase();
