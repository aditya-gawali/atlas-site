"use client";
import { useEffect, useState } from "react";
import { post } from "./api";

export type Me = { email: string; role: string; plan: string; usage: { messages: number; tokens: number }; limits: { messages: number; documents: number } };

export default function Sidebar({ me, refreshKey, onSignOut }: { me: Me; refreshKey: number; onSignOut: () => void }) {
  const [docs, setDocs] = useState<{ id: number; name: string; visibility: string }[]>([]);
  const [shared, setShared] = useState(false);
  const [note, setNote] = useState("");
  const refresh = () => fetch("/api/documents").then((r) => (r.ok ? r.json() : [])).then(setDocs);
  useEffect(() => { refresh(); }, [refreshKey]);

  async function upload(file?: File) {
    if (!file) return;
    setNote("Processing...");
    const form = new FormData();
    form.append("file", file);
    form.append("visibility", shared ? "org" : "private");
    const res = await fetch("/api/documents", { method: "POST", body: form });
    const data = await res.json();
    setNote(res.ok ? `Added ${data.chunks} chunks` : data.error);
    refresh();
  }

  async function upgrade() {
    const res = await post("/api/billing", {});
    if (res.data.url) location.href = res.data.url;
    else setNote(res.data.error);
  }

  return (
    <aside>
      <p>{me.email} ({me.role}) <button onClick={onSignOut}>Sign out</button></p>
      <p>Plan: <b>{me.plan}</b>, {me.usage.messages}/{me.limits.messages} messages, {me.usage.tokens} tokens</p>
      {me.role === "owner" && me.plan === "free" && <button onClick={upgrade}>Upgrade (test mode)</button>}
      <h3>Documents</h3>
      <label><input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} /> share with workspace</label>
      <input type="file" accept=".pdf,.txt,.md" onChange={(e) => upload(e.target.files?.[0])} />
      <p>{note}</p>
      <ul>{docs.map((d) => <li key={d.id}>{d.name} ({d.visibility})</li>)}</ul>
      {me.role === "owner" && (
        <form onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const res = await post("/api/members", Object.fromEntries(new FormData(form)));
          setNote(res.ok ? "Member added" : res.data.error);
          if (res.ok) form.reset();
        }}>
          <h3>Add member</h3>
          <input name="email" type="email" placeholder="email" required />
          <input name="password" type="password" placeholder="temporary password" minLength={10} required />
          <button>Add</button>
        </form>
      )}
    </aside>
  );
}
