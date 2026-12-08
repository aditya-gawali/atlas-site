"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import Fuse from "fuse.js";
import type { SearchEntry } from "@/lib/search";

// Ctrl/⌘+K (or "/") opens a full-text search over every section and flashcard.
export default function SearchDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [cursor, setCursor] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = /INPUT|TEXTAREA/.test(t.tagName) || t.isContentEditable;
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    if (!entries) {
      fetch("/search-index.json")
        .then((r) => r.json())
        .then(setEntries)
        .catch(() => setEntries([]));
    }
  }, [open, entries]);

  const fuse = useMemo(
    () =>
      entries
        ? new Fuse(entries, {
            keys: [
              { name: "heading", weight: 2 },
              { name: "day", weight: 1 },
              { name: "text", weight: 1 },
            ],
            threshold: 0.32,
            ignoreLocation: true,
            minMatchCharLength: 2,
          })
        : null,
    [entries],
  );

  const results = useMemo(
    () => (fuse && query.trim().length > 1 ? fuse.search(query.trim(), { limit: 8 }).map((r) => r.item) : []),
    [fuse, query],
  );

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const snippet = (e: SearchEntry) => {
    const q = query.trim().toLowerCase();
    const i = e.text.toLowerCase().indexOf(q);
    const start = Math.max(0, i - 40);
    return (start > 0 ? "…" : "") + e.text.slice(start, start + 140) + (e.text.length > start + 140 ? "…" : "");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search notes"
        className="flex items-center gap-2 rounded-full border border-line px-3 py-2 text-sm text-fg-2 hover:bg-surface"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden rounded border border-line px-1.5 text-[10px] text-muted sm:inline">Ctrl K</kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/50 p-4 pt-[12vh]" onMouseDown={() => setOpen(false)} role="dialog" aria-modal="true" aria-label="Search">
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-raised shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
            <input
              ref={input}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(results.length - 1, c + 1)); }
                else if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(0, c - 1)); }
                else if (e.key === "Enter" && results[cursor]) go(results[cursor].href);
              }}
              placeholder="Search tokens, temperature, summarization…"
              className="w-full border-b border-line bg-transparent px-5 py-4 text-base outline-none placeholder:text-muted"
            />
            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {query.trim().length < 2 && <li className="px-3 py-6 text-center text-sm text-muted">Type at least 2 characters.</li>}
              {query.trim().length > 1 && !entries && <li className="px-3 py-6 text-center text-sm text-muted">Loading…</li>}
              {query.trim().length > 1 && entries && results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No matches.</li>}
              {results.map((r, i) => (
                <li key={r.href + r.heading}>
                  <button
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => go(r.href)}
                    className={`block w-full rounded-lg px-3 py-2.5 text-left ${i === cursor ? "bg-accent-soft" : ""}`}
                  >
                    <span className="flex items-center gap-2 text-xs text-muted">
                      <span className={`rounded px-1.5 py-0.5 font-semibold ${r.kind === "card" ? "bg-secondary-soft text-secondary-text" : "bg-accent-soft text-accent-strong"}`}>
                        {r.kind === "card" ? "Flashcard" : "Note"}
                      </span>
                      {r.day}
                    </span>
                    <span className="mt-1 block text-sm font-semibold">{r.heading}</span>
                    <span className="mt-0.5 block truncate text-xs text-fg-2">{snippet(r)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
