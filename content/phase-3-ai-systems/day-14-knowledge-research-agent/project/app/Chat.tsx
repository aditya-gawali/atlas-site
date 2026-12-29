"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses, type UIMessage } from "ai";
import { useState } from "react";

type Source = { ref: string; file: string; page: number; text: string };

export default function Chat({ id, initial, onDone }: { id: string; initial: UIMessage[]; onDone: () => void }) {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, stop, error, addToolApprovalResponse } = useChat({
    id,
    messages: initial,
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    onFinish: onDone,
  });
  const busy = status === "submitted" || status === "streaming";

  return (
    <section>
      {messages.map((m) => {
        const sources = new Map<string, Source>();
        for (const p of m.parts as any[]) for (const s of p.output?.sources ?? []) sources.set(s.ref, s);
        const answer = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
        const cited = [...sources.values()].filter((s) => answer.includes(s.ref));
        return (
          <div key={m.id} style={{ margin: "16px 0" }}>
            <b>{m.role === "user" ? "You" : "Assistant"}</b>
            {(m.parts as any[]).map((part, i) => {
              if (part.type === "text") return <p key={i} style={{ whiteSpace: "pre-wrap" }}>{part.text}</p>;
              if (part.type === "tool-deleteDocument" && part.state === "approval-requested")
                return (
                  <div key={i} style={{ border: "2px solid #dc2626", padding: 8 }}>
                    Delete <b>{part.input.name}</b> (id {part.input.id})?{" "}
                    <button onClick={() => addToolApprovalResponse({ id: part.approval.id, approved: true })}>Approve</button>{" "}
                    <button onClick={() => addToolApprovalResponse({ id: part.approval.id, approved: false })}>Reject</button>
                  </div>
                );
              if (part.type.startsWith("tool-")) return <p key={i} style={{ color: "#64748b" }}>{part.type.slice(5)}: {part.state}</p>;
              return null;
            })}
            {cited.map((s) => (
              <details key={s.ref}>
                <summary>[{s.ref}] {s.file}, page {s.page}</summary>
                <p style={{ color: "#475569" }}>{s.text}</p>
              </details>
            ))}
          </div>
        );
      })}
      {error && <p style={{ color: "#dc2626" }}>Request failed. Check the server terminal.</p>}
      <form onSubmit={(e) => { e.preventDefault(); if (input.trim() && !busy) { sendMessage({ text: input }); setInput(""); } }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your documents" style={{ width: "70%", padding: 8 }} />
        <button type="submit" disabled={busy}>Send</button>
        {busy && <button type="button" onClick={stop}>Stop</button>}
      </form>
    </section>
  );
}
