"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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

// Filter chips + card slider ("Fresh breakdowns" on the home page).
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
                ? "border-accent bg-accent text-bg font-semibold"
                : "border-line text-fg-2 hover:bg-surface"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* A new key per filter starts the slider again from the first card. */}
      <Slider key={active} count={shown.length}>
        {shown.map((d) => (
          <li
            key={d.href}
            className="flex w-[85%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
          >
            <Link
              href={d.href}
              className="group flex w-full flex-col rounded-2xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-accent"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-accent-soft px-2.5 py-1 font-semibold text-accent-strong">{d.category}</span>
                <span className="font-mono text-muted">
                  {completed.includes(d.id) && <span className="mr-2 text-[color:var(--success)]">✓ Done</span>}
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
          </li>
        ))}
      </Slider>
    </div>
  );
}

const GAP = 20; // matches gap-5

// Horizontal scroll-snap track: swipe or trackpad scroll works natively, the arrows move one page.
function Slider({ count, children }: { count: number; children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const [view, setView] = useState({ first: 1, last: count, atStart: true, atEnd: true });

  const measure = useCallback(() => {
    const el = track.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const step = card.offsetWidth + GAP;
    const perPage = Math.max(1, Math.floor((el.clientWidth + GAP) / step));
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    const first = atEnd ? Math.max(1, count - perPage + 1) : Math.round(el.scrollLeft / step) + 1;
    setView({ first, last: Math.min(count, first + perPage - 1), atStart: el.scrollLeft <= 2, atEnd });
  }, [count]);

  useEffect(() => {
    const observer = new ResizeObserver(measure); // also runs once when observation starts
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
  }, [measure]);

  const move = (direction: 1 | -1) => track.current?.scrollBy({ left: direction * (track.current.clientWidth + GAP) });
  const arrow =
    "h-10 w-10 rounded-full border border-line text-lg text-fg-2 transition-colors hover:border-accent hover:bg-surface disabled:pointer-events-none disabled:opacity-35";

  return (
    <div className="mt-6" role="region" aria-roledescription="carousel" aria-label="All days">
      <ul
        ref={track}
        onScroll={measure}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto py-1 [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      <div className="mt-4 flex items-center justify-between">
        <p className="font-mono text-xs text-muted">
          {view.first}–{view.last} of {count}
        </p>
        <div className="flex gap-2">
          <button type="button" className={arrow} onClick={() => move(-1)} disabled={view.atStart} aria-label="Previous days">
            ←
          </button>
          <button type="button" className={arrow} onClick={() => move(1)} disabled={view.atEnd} aria-label="Next days">
            →
          </button>
        </div>
      </div>
    </div>
  );
}
