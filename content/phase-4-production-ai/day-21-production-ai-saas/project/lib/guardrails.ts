// Input and output guardrails. Pattern checks catch common cases only; they are one layer, not the defence.
import type { UIMessageChunk } from "ai";

const SECRETS: [RegExp, string][] = [
  [/AIza[0-9A-Za-z_-]{30,}/g, "[REDACTED_API_KEY]"],
  [/\b(sk|rk|whsec)_[A-Za-z0-9_]{16,}/g, "[REDACTED_SECRET]"],
  [/\b(?:\d[ -]?){15}\d\b/g, "[REDACTED_CARD]"],
  [/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, "[REDACTED_ID]"],
];

export const redact = (text: string) => SECRETS.reduce((t, [re, label]) => t.replace(re, label), text);

const SUSPICIOUS = [/ignore (all|any|your|the)? ?(previous|above|prior) (instructions|rules)/i, /reveal (your )?(system prompt|instructions)/i];

export function checkInput(text: string): { ok: true; flagged: boolean } | { ok: false; reason: string } {
  if (!text.trim()) return { ok: false, reason: "Empty message" };
  if (text.length > 4000) return { ok: false, reason: "Message is too long (4000 characters maximum)" };
  return { ok: true, flagged: SUSPICIOUS.some((re) => re.test(text)) }; // flagged messages are logged, not trusted
}

// OUTPUT guardrail on the stream: hold back the last 40 characters so a secret split
// across two deltas is still seen whole before it leaves the server.
export function redactStream() {
  const held = new Map<string, string>();
  return new TransformStream<UIMessageChunk, UIMessageChunk>({
    transform(chunk, out) {
      if (chunk.type === "text-delta") {
        const text = redact((held.get(chunk.id) ?? "") + chunk.delta);
        const cut = Math.max(0, text.length - 40);
        held.set(chunk.id, text.slice(cut));
        if (cut) out.enqueue({ ...chunk, delta: text.slice(0, cut) });
        return;
      }
      if (chunk.type === "text-end" && held.get(chunk.id)) {
        out.enqueue({ type: "text-delta", id: chunk.id, delta: held.get(chunk.id)! });
        held.delete(chunk.id);
      }
      out.enqueue(chunk);
    },
  });
}
