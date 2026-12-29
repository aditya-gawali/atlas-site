// The SERVER owns the conversation. From the browser we accept only a new question,
// or a yes/no for an approval that the server itself is waiting on.
import type { UIMessage } from "ai";
import { db } from "./db";
import { redact } from "./guardrails";

export function loadChat(userId: number, id: string): UIMessage[] {
  const row = db.prepare("SELECT messages FROM chats WHERE id = ? AND user_id = ?").get(id, userId) as { messages: string } | undefined;
  return row ? JSON.parse(row.messages) : [];
}

export const saveChat = (userId: number, id: string, messages: UIMessage[]) =>
  db.prepare("INSERT INTO chats (id, user_id, messages) VALUES (?, ?, ?) ON CONFLICT(id, user_id) DO UPDATE SET messages = excluded.messages")
    .run(id, userId, redact(JSON.stringify(messages)));

export const textOf = (m?: UIMessage) => m?.parts.map((p) => (p.type === "text" ? p.text : "")).join("") ?? "";

export function applyClientMessage(stored: UIMessage[], incoming: UIMessage): UIMessage[] {
  if (incoming.role === "user") {
    // An unanswered approval is dropped: asking something new does not approve it.
    const settled = stored.map((m) => ({ ...m, parts: m.parts.filter((p: any) => p.state !== "approval-requested") }));
    return [...settled, { id: incoming.id, role: "user", parts: [{ type: "text", text: redact(textOf(incoming)) }] }];
  }
  const answers = new Map<string, boolean>();
  for (const p of incoming.parts as any[]) if (p.state === "approval-responded") answers.set(p.approval.id, p.approval.approved === true);
  return stored.map((m) => ({
    ...m,
    parts: m.parts.map((p: any) =>
      p.state === "approval-requested" && answers.has(p.approval.id)
        ? { ...p, state: "approval-responded", approval: { ...p.approval, approved: answers.get(p.approval.id) } }
        : p),
  }));
}
