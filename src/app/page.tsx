import Link from "next/link";
import { getPhases, type DayMeta } from "@/lib/content";
import DayGrid, { type DayCardData } from "@/components/DayGrid";

function categoryOf(d: DayMeta): string {
  if (/project/i.test(d.title)) return "Project";
  if (/prompt/i.test(d.title)) return "Prompting";
  if (/context/i.test(d.title)) return "Context";
  return "Concepts";
}

/** Heading text without leading emoji/numbering, e.g. "3. Tokens and tokenization" -> "Tokens and tokenization". */
const topicName = (t: string) => t.replace(/^[^\p{L}\p{N}]+/u, "").replace(/^\d+\.\s*/, "");

export default function Home() {
  const phases = getPhases();
  const totalDays = phases.reduce((n, p) => n + p.days.length, 0);
  const totalCards = phases.reduce((n, p) => n + p.days.reduce((m, d) => m + d.cardCount, 0), 0);
  const first = phases[0]?.days[0];

  const items: DayCardData[] = phases.flatMap((p) =>
    p.days.map((d) => ({
      id: `${p.slug}/${d.slug}`,
      href: `/${p.slug}/${d.slug}/`,
      number: d.number,
      title: d.title,
      goal: d.goal,
      category: categoryOf(d),
      minutes: d.minutes,
      sections: d.headings.filter((h) => h.level === 2).length,
      cards: d.cardCount,
      phaseLabel: `Phase ${p.number}`,
    })),
  );

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-80 w-[40rem] -translate-x-1/2 rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(closest-side, var(--accent), transparent)" }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-raised px-4 py-1.5 text-xs font-medium text-fg-2">
            <span className="flex gap-1" aria-hidden>
              <i className="h-1.5 w-1.5 rounded-full bg-[#ff6b6b]" />
              <i className="h-1.5 w-1.5 rounded-full bg-[#f5c542]" />
              <i className="h-1.5 w-1.5 rounded-full bg-[#4fd08a]" />
            </span>
            Study notes for aspiring AI engineers
          </span>
          <h1 className="mt-8 text-5xl font-bold tracking-tight sm:text-7xl">AI Engg Atlas</h1>
          <div className="mx-auto mt-5 h-0.5 w-12 bg-secondary" aria-hidden />
          <p className="mt-6 text-2xl font-semibold sm:text-3xl">Become an AI engineer. One concept a day.</p>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-fg-2">
            Clear notes, diagrams, flashcards and hands-on code on how LLMs work, how to prompt them,
            and how to manage their context, built day by day into a real multimodal assistant.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            {first && (
              <Link
                href={`/${phases[0].slug}/${first.slug}/`}
                className="rounded-full bg-fg px-6 py-3 text-sm font-semibold text-[var(--background)] hover:opacity-90"
              >
                Start with Day 1
              </Link>
            )}
            <Link href="#topics" className="rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white hover:opacity-90">
              Explore the Atlas
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted">
            {totalDays} days · {totalCards} flashcards · 1 hands-on project
          </p>
        </div>
      </section>

      {/* ---------- Fresh breakdowns ---------- */}
      <section id="topics" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-secondary-text">Fresh breakdowns</p>
        <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Pick up where you left off</h2>
        <div className="mt-8">
          <DayGrid items={items} />
        </div>
      </section>

      {/* ---------- Learning paths ---------- */}
      {phases.map((p) => (
        <section key={p.slug} id={p.slug} className="border-t border-line bg-band">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">Phase {p.number}</p>
              <h2 className="mt-2 font-display text-4xl font-semibold leading-tight tracking-tight">{p.title}</h2>
              <p className="mt-4 text-fg-2">{p.objective}</p>
              <dl className="mt-8 grid grid-cols-3 gap-4 text-center">
                {[
                  [p.days.length, "Days"],
                  [p.days.reduce((n, d) => n + d.headings.filter((h) => h.level === 2).length, 0), "Sections"],
                  [p.days.reduce((n, d) => n + d.cardCount, 0), "Flashcards"],
                ].map(([n, label]) => (
                  <div key={label} className="rounded-xl border border-line bg-raised p-3">
                    <dt className="sr-only">{label}</dt>
                    <dd className="text-2xl font-bold">{n}</dd>
                    <p className="text-xs text-muted">{label}</p>
                  </div>
                ))}
              </dl>
              <ul className="mt-8 space-y-3 text-sm">
                {[
                  ["Why before what", "every idea explained from first principles"],
                  ["A diagram at every step", "complex ideas broken into small parts"],
                  ["Learn, then build", "hands-on code and a project to apply it"],
                ].map(([t, s]) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-secondary" aria-hidden />
                    <span><strong className="text-fg">{t}</strong> <span className="text-fg-2">{s}</span></span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">The learning path</p>
              <ol className="mt-4 space-y-3">
                {p.days.map((d) => {
                  const topics = d.headings
                    .filter((h) => h.level === 2 && /^\W*\d+\./u.test(h.text))
                    .slice(0, 3)
                    .map((h) => topicName(h.text));
                  return (
                    <li key={d.slug}>
                      <Link
                        href={`/${p.slug}/${d.slug}/`}
                        className="group flex gap-5 rounded-2xl border border-line bg-raised p-5 transition hover:border-accent"
                      >
                        <span className="font-mono text-2xl font-semibold text-accent">{String(d.number).padStart(2, "0")}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-lg font-semibold group-hover:text-accent-strong">{d.title}</span>
                          {topics.length > 0 && <span className="mt-1 block text-sm text-fg-2">{topics.join(" · ")}</span>}
                          <span className="mt-2 block text-xs text-muted">
                            {d.minutes} min read · {d.cardCount} flashcards{d.codeFileCount ? ` · ${d.codeFileCount} code files` : ""}
                          </span>
                        </span>
                        <span aria-hidden className="self-center text-xl text-muted group-hover:text-accent">→</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
