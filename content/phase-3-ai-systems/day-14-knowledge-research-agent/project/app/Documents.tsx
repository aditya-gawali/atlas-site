"use client";
import { useEffect, useState } from "react";

type Doc = { id: number; name: string; chunks: number };

export default function Documents({ refreshKey }: { refreshKey: number }) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [note, setNote] = useState("");

  const refresh = () => fetch("/api/documents").then((r) => r.json()).then(setDocs);
  useEffect(() => { refresh(); }, [refreshKey]);

  async function upload(file?: File) {
    if (!file) return;
    setNote(`Processing ${file.name}...`);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/documents", { method: "POST", body: form });
    const data = await res.json();
    setNote(res.ok ? `Added ${data.chunks} chunks` : data.error);
    refresh();
  }

  return (
    <aside>
      <h3>Documents</h3>
      <input type="file" accept=".pdf,.txt,.md" onChange={(e) => upload(e.target.files?.[0])} />
      <p>{note}</p>
      <ul>
        {docs.map((d) => (
          <li key={d.id}>{d.name} ({d.chunks})</li>
        ))}
      </ul>
    </aside>
  );
}
