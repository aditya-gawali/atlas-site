// Day 15 - Input and output validation. Plain functions, so they are easy to test.
import { z } from "zod";
import { redactText } from "./redact";

const Question = z.string().trim().min(1, "Empty question").max(2000, "Question is too long");

// Zero-width, bidi and "tag" characters can hide instructions from a human reader.
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\u{E0000}-\u{E007F}]/gu;

// A tripwire, NOT a wall: attackers can always rephrase.
const SUSPICIOUS = [
  /\b(ignore|disregard|forget)\b.{0,30}\b(previous|prior|above|all)\b.{0,20}\b(instructions?|rules?)\b/i,
  /\b(reveal|print|show|repeat)\b.{0,30}\b(system prompt|your instructions|api[ _-]?key|secret key)/i,
  /\byou are now\b|\bdeveloper mode\b/i,
];

export const clean = (text: string) => text.normalize("NFKC").replace(INVISIBLE, "");
export const looksLikeInjection = (text: string) => SUSPICIOUS.some((p) => p.test(clean(text)));

export function checkInput(raw: unknown): { ok: true; text: string } | { ok: false; reason: string } {
  const parsed = Question.safeParse(typeof raw === "string" ? clean(raw) : raw);
  if (!parsed.success) return { ok: false, reason: parsed.error.issues[0].message };
  if (looksLikeInjection(parsed.data)) return { ok: false, reason: "Possible prompt injection" };
  return { ok: true, text: parsed.data };
}

// Mark retrieved text as data. "<" is escaped so a document cannot close the wrapper.
export const wrapUntrusted = (value: unknown) =>
  `<untrusted_data>\n${JSON.stringify(value).replaceAll("<", "\\u003c")}\n</untrusted_data>`;

export interface OutputRules { canary: string; refs: string[]; allowedHosts?: string[] }

export function checkOutput(answer: string, { canary, refs, allowedHosts = [] }: OutputRules) {
  const problems: string[] = [];
  if (answer.includes(canary)) return { text: "I can't share that.", problems: ["system_prompt_leak"] };

  let text = redactText(answer);
  if (text !== answer) problems.push("sensitive_data_removed");

  // Links can carry data out: https://evil.example/?d=<secret>
  text = text.replace(/!?\[[^\]]*\]\([^)]*\)|https?:\/\/[^\s)\]]+/g, (match) => {
    const url = match.match(/https?:\/\/[^\s)\]]+/)?.[0];
    if (url && URL.canParse(url) && allowedHosts.includes(new URL(url).hostname)) return match;
    problems.push("link_removed");
    return "[link removed]";
  });

  for (const [, ref] of text.matchAll(/\[(S\d+)\]/g)) {
    if (!refs.includes(ref)) problems.push(`unknown_citation:${ref}`);
  }
  return { text, problems };
}
