"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses, type UIMessage } from "ai";
import { useState } from "react";

export default function Chat({ id, initial, onDone }: { id: string; initial: UIMessage[]; onDone: () => void }) {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, stop, error, addToolApprovalResponse } = useChat({
    id,
    messages: initial,
    // Send only the newest message: the server keeps the history.
    transport: new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ id, messages }) => ({ body: { id, message: messages.at(-1) } }),
    }),
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    onFinish: onDone,
  });
  const busy = status === "submitted" || status === "streaming";

  return (
    <section>
      {messages.map((m) => {
        const parts = m.parts as any[];
        const answer = parts.map((p) => (p.type === "text" ? p.text : "")).join("");
        const sources = parts.flatMap((p) => p.output?.sources ?? []).filter((s) => answer.includes(s.ref));
        return (
          <div key={m.id} style={{ margin: "16px 0" }}>
            <b>{m.role === "user" ? "You" : "Assistant"}</b>
            {parts.map((part, i) => {
              if (part.type === "text") return <p key={i} style={{ whiteSpace: "pre-wrap" }}>{part.text}</p>;
              if (part.state === "approval-requested")
                return (
                  <div key={i} style={{ border: "2px solid #dc2626", padding: 8 }}>
                    Delete <b>{part.input.name}</b>?{" "}
                    <button onClick={() => addToolApprovalResponse({ id: part.approval.id, approved: true })}>Approve</button>{" "}
                    <button onClick={() => addToolApprovalResponse({ id: part.approval.id, approved: false })}>Reject</button>
                  </div>
                );
              if (part.type.startsWith("tool-")) return <p key={i} style={{ color: "#64748b" }}>{part.type.slice(5)}: {part.state}</p>;
              return null;
            })}
            {[...new Map(sources.map((s) => [s.ref, s])).values()].map((s) => (
              <details key={s.ref}><summary>[{s.ref}] {s.file}, page {s.page}</summary><p>{s.text}</p></details>
            ))}
          </div>
        );
      })}
      {error && <p style={{ color: "#dc2626" }}>{error.message}</p>}
      <form onSubmit={(e) => { e.preventDefault(); if (input.trim() && !busy) { sendMessage({ text: input }); setInput(""); } }}>
        <input value={input} maxLength={4000} onChange={(e) => setInput(e.target.value)} placeholder="Ask your documents" style={{ width: "70%", padding: 8 }} />
        <button disabled={busy}>Send</button>
        {busy && <button type="button" onClick={stop}>Stop</button>}
      </form>
    </section>
  );
}
