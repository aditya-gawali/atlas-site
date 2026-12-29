"use client";
import type { UIMessage } from "ai";
import { useEffect, useState } from "react";
import { post } from "./api";
import Chat from "./Chat";
import Sidebar, { type Me } from "./Sidebar";

export default function Page() {
  const [me, setMe] = useState<Me | null>(null);
  const [chat, setChat] = useState<{ id: string; initial: UIMessage[] } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");

  const loadMe = () => fetch("/api/auth").then(async (r) => setMe(r.ok ? await r.json() : null));
  async function open(id: string) {
    localStorage.setItem("chatId", id);
    const res = await fetch(`/api/chat?id=${encodeURIComponent(id)}`);
    setChat({ id, initial: res.ok ? await res.json() : [] });
  }
  useEffect(() => { loadMe(); }, []);
  useEffect(() => { if (me?.email) open(localStorage.getItem("chatId") ?? crypto.randomUUID()); }, [me?.email]);

  async function auth(action: string, form?: HTMLFormElement) {
    const res = await post("/api/auth", { action, ...(form ? Object.fromEntries(new FormData(form)) : {}) });
    setError(res.ok ? "" : res.data.error);
    if (action === "logout") setChat(null);
    loadMe();
  }

  if (!me)
    return (
      <main style={{ maxWidth: 320, margin: "80px auto", fontFamily: "system-ui" }}>
        <h1>Knowledge assistant</h1>
        <form onSubmit={(e) => { e.preventDefault(); const by = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement; auth(by.value, e.currentTarget); }}>
          <input name="email" type="email" placeholder="email" required />
          <input name="password" type="password" placeholder="password (10+ characters)" minLength={10} required />
          <input name="workspace" placeholder="workspace name (new accounts)" />
          <button value="login">Sign in</button> <button value="register">Create workspace</button>
        </form>
        <p style={{ color: "#dc2626" }}>{error}</p>
      </main>
    );

  return (
    <main style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 24, maxWidth: 1000, margin: "24px auto", fontFamily: "system-ui" }}>
      <Sidebar me={me} refreshKey={refreshKey} onSignOut={() => auth("logout")} />
      <div>
        <button onClick={() => { setChat(null); open(crypto.randomUUID()); }}>New chat</button>
        {chat && <Chat key={chat.id} id={chat.id} initial={chat.initial} onDone={() => { setRefreshKey((k) => k + 1); loadMe(); }} />}
      </div>
    </main>
  );
}
