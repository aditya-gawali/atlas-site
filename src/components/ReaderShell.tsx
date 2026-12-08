"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useCompleted } from "@/lib/progress";

interface NavDay {
  slug: string;
  number: number;
  title: string;
}

// Page frame for lessons: breadcrumb bar + collapsible course menu ("[" toggles it).
export default function ReaderShell({
  phaseSlug,
  phaseTitle,
  days,
  activeSlug,
  breadcrumb,
  children,
}: {
  phaseSlug: string;
  phaseTitle: string;
  days: NavDay[];
  activeSlug: string;
  breadcrumb: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const completed = useCompleted();

  useEffect(() => {
    // Restore the saved choice after hydration (default: open on wide screens only).
    const saved = localStorage.getItem("atlas-menu");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(saved ? saved === "1" : window.innerWidth >= 1024);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "[" && !/INPUT|TEXTAREA/.test(t.tagName) && !t.isContentEditable) toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function toggle() {
    setOpen((o) => {
      localStorage.setItem("atlas-menu", o ? "0" : "1");
      return !o;
    });
  }

  return (
    <div className="mx-auto max-w-[88rem] px-4 sm:px-6">
      <div className="flex items-center gap-3 py-4 no-print">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          title="Hide or show the course menu ( [ )"
          className="flex shrink-0 items-center gap-2 rounded-full border border-line px-3.5 py-1.5 text-xs font-medium text-fg-2 hover:bg-surface"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></svg>
          {open ? "Hide menu" : "Show menu"}
        </button>
        <div className="min-w-0 overflow-x-auto">{breadcrumb}</div>
      </div>

      <div className={`grid gap-8 ${open ? "lg:grid-cols-[15rem_minmax(0,1fr)]" : ""}`}>
        {open && (
          <aside className="no-print lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{phaseTitle}</p>
            <ul className="space-y-1">
              {days.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/${phaseSlug}/${d.slug}/`}
                    aria-current={d.slug === activeSlug ? "page" : undefined}
                    className={`flex gap-3 rounded-lg px-3 py-2 text-sm leading-snug ${
                      d.slug === activeSlug
                        ? "bg-accent-soft font-medium text-accent-strong"
                        : "text-fg-2 hover:bg-surface hover:text-fg"
                    }`}
                  >
                    <span className="font-mono text-xs text-muted">{String(d.number).padStart(2, "0")}</span>
                    <span className="flex-1">{d.title}</span>
                    {completed.includes(`${phaseSlug}/${d.slug}`) && (
                      <span className="text-[color:var(--success)]" title="Completed" aria-label="Completed">✓</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
