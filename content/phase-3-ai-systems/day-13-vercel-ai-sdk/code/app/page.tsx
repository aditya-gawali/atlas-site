"use client";
// CLIENT: keeps the message list and renders each PART. No API keys here.
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";

export default function Page() {
  const [input, setInput] = useState("");
  const [summary, setSummary] = useState("");
  const { messages, sendMessage, status, stop, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const busy = status === "submitted" || status === "streaming";

  async function summarise() {
    const transcript = messages
      .map((m) => `${m.role}: ${m.parts.map((p) => (p.type === "text" ? p.text : "")).join("")}`)
      .join("\n");
    const res = await fetch("/api/summary", { method: "POST", body: JSON.stringify({ transcript }) });
    setSummary(JSON.stringify(await res.json(), null, 2));
  }

  return (
    <main style={{ maxWidth: 700, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Policy assistant</h1>
      {messages.map((m) => (
        <div key={m.id} style={{ margin: "12px 0" }}>
          <b>{m.role === "user" ? "You" : "Assistant"}</b>
          {m.parts.map((part, i) => {
            if (part.type === "text") return <p key={i} style={{ whiteSpace: "pre-wrap" }}>{part.text}</p>;
            if (part.type === "tool-searchDocs")
              return <p key={i} style={{ color: "#64748b" }}>{part.state === "output-available" ? "Searched the documents" : "Searching the documents..."}</p>;
            return null;
          })}
        </div>
      ))}
      {error && <p style={{ color: "#dc2626" }}>Something went wrong. Check the server terminal.</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim() || busy) return;
          sendMessage({ text: input });
          setInput("");
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="How many leave days do I get?" style={{ width: "70%", padding: 8 }} />
        <button type="submit" disabled={busy}>Send</button>
        {busy && <button type="button" onClick={stop}>Stop</button>}
      </form>
      <button onClick={summarise} disabled={!messages.length || busy}>Summarise chat</button>
      <pre>{summary}</pre>
    </main>
  );
}
