"use client";
import type { UIMessage } from "ai";
import { useEffect, useState } from "react";
import Chat from "./Chat";
import Documents from "./Documents";

export default function Page() {
  const [chat, setChat] = useState<{ id: string; initial: UIMessage[] } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Load the saved conversation before mounting the chat.
  async function open(id: string) {
    localStorage.setItem("chatId", id);
    const initial = await (await fetch(`/api/chat?id=${encodeURIComponent(id)}`)).json();
    setChat({ id, initial });
  }
  useEffect(() => { open(localStorage.getItem("chatId") ?? crypto.randomUUID()); }, []);

  return (
    <main style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 24, maxWidth: 1000, margin: "32px auto", fontFamily: "system-ui" }}>
      <Documents refreshKey={refreshKey} />
      <div>
        <h1>Knowledge base + research agent</h1>
        <button onClick={() => { setChat(null); open(crypto.randomUUID()); }}>New chat</button>
        {chat ? <Chat key={chat.id} id={chat.id} initial={chat.initial} onDone={() => setRefreshKey((k) => k + 1)} /> : <p>Loading...</p>}
      </div>
    </main>
  );
}
