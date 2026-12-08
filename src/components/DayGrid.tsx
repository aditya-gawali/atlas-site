"use client";

import Link from "next/link";
import { useState } from "react";
import { useCompleted } from "@/lib/progress";

export interface DayCardData {
  /** progress id: "<phase>/<day>" */
  id: string;
  href: string;
  number: number;
  title: string;
  goal: string;
  category: string;
  minutes: number;
  sections: number;
  cards: number;
  phaseLabel: string;
}

// Filter chips + card grid ("Fresh breakdowns" on the home page).
export default function DayGrid({ items }: { items: DayCardData[] }) {
  const categories = ["All", ...Array.from(new Set(items.map((i) => i.category)))];
  const [active, setActive] = useState("All");
  const completed = useCompleted();
  const shown = active === "All" ? items : items.filter((i) => i.category === active);

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter notes">
        {categories.map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={active === c}
            onClick={() => setActive(c)}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              active === c
                ? "border-accent bg-accent text-[var(--background)] font-semibold"
                : "border-line text-fg-2 hover:bg-surface"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((d) => (
          <Link
            key={d.href}
            href={d.href}
            className="group flex flex-col rounded-2xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-accent"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="rounded-full bg-accent-soft px-2.5 py-1 font-semibold text-accent-strong">{d.category}</span>
              <span className="font-mono text-muted">
                {completed.includes(d.id) && <span className="mr-2 text-[var(--success)]">✓ Done</span>}
                Day {String(d.number).padStart(2, "0")}
              </span>
            </div>
            <h3 className="mt-4 font-display text-2xl font-semibold leading-snug">{d.title}</h3>
            <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-fg-2">{d.goal}</p>
            <p className="mt-4 text-xs text-muted">
              {d.minutes} min · {d.sections} sections · {d.cards} flashcards
            </p>
            <span className="mt-4 text-sm font-medium text-accent-strong group-hover:underline">Open the notes →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
