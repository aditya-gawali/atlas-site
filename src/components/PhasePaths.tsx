"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCompleted } from "@/lib/progress";

export interface PhasePath {
  slug: string;
  number: number;
  title: string;
  objective: string;
  sections: number;
  cards: number;
  days: {
    slug: string;
    number: number;
    title: string;
    minutes: number;
    cards: number;
    codeFiles: number;
    topics: string[];
  }[];
}

// Learning paths: a phase sidebar, showing one phase's days at a time.
export default function PhasePaths({ phases }: { phases: PhasePath[] }) {
  const [active, setActive] = useState(phases[0]?.slug);
  const completed = useCompleted();

  // "/#<phase-slug>" (lesson breadcrumbs) opens that phase.
  useEffect(() => {
    const fromHash = () => {
      const slug = window.location.hash.slice(1);
      if (!phases.some((p) => p.slug === slug)) return;
      setActive(slug);
      document.getElementById("paths")?.scrollIntoView();
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [phases]);

  function select(slug: string) {
    setActive(slug);
    window.history.replaceState(null, "", `#${slug}`);
    // Coming from far down a long phase: bring the top of the new one into view.
    const section = document.getElementById("paths");
    if (section && section.getBoundingClientRect().top < 0) section.scrollIntoView();
  }

  return (
    <section id="paths" className="scroll-mt-16 border-t border-line bg-band">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">The learning path</p>
        <div className="mt-6 grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <nav aria-label="Phases">
              <ul className="flex gap-2 overflow-x-auto lg:flex-col">
                {phases.map((p) => {
                  const done = p.days.filter((d) => completed.includes(`${p.slug}/${d.slug}`)).length;
                  const on = p.slug === active;
                  return (
                    <li key={p.slug} className="shrink-0 lg:shrink">
                      <button
                        type="button"
                        onClick={() => select(p.slug)}
                        aria-current={on ? "true" : undefined}
                        className={`w-56 rounded-xl border p-4 text-left transition lg:w-full ${
                          on ? "border-accent bg-accent-soft" : "border-line bg-raised hover:border-accent"
                        }`}
                      >
                        <span className="block text-xs font-semibold uppercase tracking-widest text-accent-strong">
                          Phase {p.number}
                        </span>
                        <span className="mt-1 block font-semibold leading-snug">{p.title}</span>
                        <span className="mt-1 block text-xs text-muted">
                          Days {p.days[0]?.number}–{p.days[p.days.length - 1]?.number} · {done}/{p.days.length} done
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          {phases.map((p) => (
            <div key={p.slug} id={p.slug} hidden={p.slug !== active} className="min-w-0">
              <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{p.title}</h2>
              <p className="mt-3 max-w-3xl text-fg-2">{p.objective}</p>
              <p className="mt-3 text-xs text-muted">
                {p.days.length} days · {p.sections} sections · {p.cards} flashcards
              </p>
              <ol className="mt-6 grid gap-3 xl:grid-cols-2">
                {p.days.map((d) => (
                  <li key={d.slug}>
                    <Link
                      href={`/${p.slug}/${d.slug}/`}
                      className="group flex h-full gap-4 rounded-2xl border border-line bg-raised p-4 transition hover:border-accent"
                    >
                      <span className="font-mono text-xl font-semibold text-accent">{String(d.number).padStart(2, "0")}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold group-hover:text-accent-strong">{d.title}</span>
                        {d.topics.length > 0 && (
                          <span className="mt-1 line-clamp-2 text-sm text-fg-2">{d.topics.join(" · ")}</span>
                        )}
                        <span className="mt-2 block text-xs text-muted">
                          {d.minutes} min read · {d.cards} flashcards{d.codeFiles ? ` · ${d.codeFiles} code files` : ""}
                        </span>
                      </span>
                      {completed.includes(`${p.slug}/${d.slug}`) && (
                        <span className="text-[color:var(--success)]" title="Completed" aria-label="Completed">✓</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
