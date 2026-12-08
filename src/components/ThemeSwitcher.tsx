"use client";

import { useEffect, useRef, useState } from "react";

type Theme = "light" | "dark" | "sepia";
const THEMES: { id: Theme; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "sepia", label: "Sepia" },
];
const ACCENTS = [
  { id: "violet", color: "#8f78f2" },
  { id: "teal", color: "#3fd0bb" },
  { id: "blue", color: "#6e9bff" },
  { id: "rose", color: "#ff7fa5" },
];

function apply(theme: Theme, accent: string) {
  const el = document.documentElement;
  el.setAttribute("data-theme", theme);
  if (accent === "violet") el.removeAttribute("data-accent");
  else el.setAttribute("data-accent", accent);
}

export default function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [accent, setAccent] = useState("violet");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Sync state with what the inline init script applied before paint.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme((localStorage.getItem("atlas-theme") as Theme) || "dark");
    setAccent(localStorage.getItem("atlas-accent") || "violet");
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const choose = (t: Theme, a: string) => {
    setTheme(t);
    setAccent(a);
    localStorage.setItem("atlas-theme", t);
    localStorage.setItem("atlas-accent", a);
    apply(t, a);
  };

  const isDark = theme === "dark";

  return (
    <div className="relative flex items-center gap-1" ref={box}>
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label="Dark mode"
        onClick={() => choose(isDark ? "light" : "dark", accent)}
        className="grid h-9 w-9 place-items-center rounded-full border border-line text-fg-2 hover:bg-surface"
      >
        {isDark ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        )}
      </button>
      <button
        type="button"
        aria-label="More reading themes and accent colour"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid h-9 w-7 place-items-center rounded-full text-fg-2 hover:bg-surface"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m6 9 6 6 6-6" /></svg>
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-60 rounded-xl border border-line bg-raised p-3 shadow-2xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Reading theme</p>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => choose(t.id, accent)}
                className={`rounded-lg border px-2 py-2 text-sm ${
                  theme === t.id ? "border-accent bg-accent-soft text-accent-strong" : "border-line text-fg-2 hover:bg-surface"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-muted">Accent colour</p>
          <div className="flex gap-3">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                aria-label={`${a.id} accent`}
                onClick={() => choose(theme, a.id)}
                style={{ background: a.color }}
                className={`h-7 w-7 rounded-full ring-offset-2 ring-offset-[color:var(--surface-raised)] ${
                  accent === a.id ? "ring-2 ring-[color:var(--text)]" : ""
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
