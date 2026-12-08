import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDay, getPhase, getPhases } from "@/lib/content";
import Markdown, { prepareMarkdown } from "@/components/Markdown";
import CodeFiles from "@/components/CodeFiles";
import ReaderShell from "@/components/ReaderShell";
import Toc from "@/components/Toc";
import ReadingProgress from "@/components/ReadingProgress";
import CompleteButton from "@/components/CompleteButton";

export const dynamicParams = false;

export function generateStaticParams() {
  return getPhases().flatMap((p) => p.days.map((d) => ({ phase: p.slug, day: d.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[phase]/[day]">): Promise<Metadata> {
  const { phase, day } = await params;
  const page = getDay(phase, day);
  return page
    ? { title: `Day ${page.meta.number}: ${page.meta.title}`, description: page.meta.goal }
    : {};
}

export default async function DayPage({ params }: PageProps<"/[phase]/[day]">) {
  const { phase: phaseSlug, day: daySlug } = await params;
  const phase = getPhase(phaseSlug);
  const page = getDay(phaseSlug, daySlug);
  if (!phase || !page) notFound();

  const { meta, prev, next } = page;
  const source = prepareMarkdown(page.notes, phaseSlug, daySlug);
  const toc = [...meta.headings, ...(page.codeFiles.length ? [{ id: "code", text: "Code from today", level: 2 as const }] : [])];

  const breadcrumb = (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 whitespace-nowrap text-sm text-muted">
      <Link href="/" className="hover:text-fg">Home</Link>
      <span>/</span>
      <Link href={`/#${phase.slug}`} className="hover:text-fg">Phase {phase.number}: {phase.title}</Link>
      <span>/</span>
      <span className="text-fg-2">Day {meta.number}</span>
    </nav>
  );

  return (
    <ReaderShell
      phaseSlug={phase.slug}
      phaseTitle={`Phase ${phase.number} · ${phase.title}`}
      days={phase.days.map((d) => ({ slug: d.slug, number: d.number, title: d.title }))}
      activeSlug={daySlug}
      breadcrumb={breadcrumb}
    >
      <ReadingProgress />
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_14rem]">
        <article className="min-w-0">
          {/* Hero */}
          <header className="relative overflow-hidden rounded-2xl border border-line bg-band px-6 py-10 sm:px-10 sm:py-12">
            <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
            <span
              aria-hidden
              className="pointer-events-none absolute -right-2 -top-6 select-none font-display text-[9rem] font-bold leading-none text-accent/10 sm:text-[12rem]"
            >
              {String(meta.number).padStart(2, "0")}
            </span>
            <div className="relative">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">
                Phase {phase.number} · Day {meta.number}
              </p>
              <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                {meta.title}
              </h1>
              {meta.goal && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-fg-2">{meta.goal}</p>}
              <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium">
                <span className="rounded-full bg-secondary-soft px-3 py-1 text-secondary-text">{meta.minutes} min read</span>
                <span className="rounded-full bg-accent-soft px-3 py-1 text-accent-strong">{meta.headings.filter((h) => h.level === 2).length} sections</span>
                {meta.cardCount > 0 && (
                  <Link href={`/${phase.slug}/${daySlug}/flashcards/`} className="rounded-full border border-accent-border bg-raised px-3 py-1 text-accent-strong hover:bg-accent-soft">
                    {meta.cardCount} flashcards →
                  </Link>
                )}
                {meta.codeFileCount > 0 && <span className="rounded-full border border-line bg-raised px-3 py-1 text-fg-2">{meta.codeFileCount} code files</span>}
                <span className="rounded-full border border-line bg-raised px-3 py-1 text-fg-2">Beginner friendly</span>
                <CompleteButton id={`${phase.slug}/${daySlug}`} />
              </div>
            </div>
          </header>

          <div className="mt-10">
            <Markdown source={source} />
            <CodeFiles files={page.codeFiles} />
            {meta.cardCount > 0 && (
              <Link
                href={`/${phase.slug}/${daySlug}/flashcards/`}
                className="mt-16 flex items-center justify-between rounded-2xl border border-accent-border bg-accent-soft p-6 hover:border-accent no-print"
              >
                <span>
                  <span className="block font-display text-2xl font-semibold">Test yourself</span>
                  <span className="mt-1 block text-sm text-fg-2">Practise today&apos;s {meta.cardCount} flashcards and the mini quiz.</span>
                </span>
                <span aria-hidden className="text-2xl text-accent-strong">→</span>
              </Link>
            )}
          </div>

          {/* Prev / next */}
          <nav className="mt-16 grid gap-4 border-t border-line pt-8 sm:grid-cols-2 no-print" aria-label="Lesson navigation">
            {prev ? (
              <Link href={`/${phase.slug}/${prev.slug}/`} className="rounded-xl border border-line p-4 hover:border-accent hover:bg-surface">
                <span className="text-xs uppercase tracking-wider text-muted">← Previous</span>
                <span className="mt-1 block font-medium">Day {prev.number}: {prev.title}</span>
              </Link>
            ) : <span />}
            {next && (
              <Link href={`/${phase.slug}/${next.slug}/`} className="rounded-xl border border-line p-4 text-right hover:border-accent hover:bg-surface">
                <span className="text-xs uppercase tracking-wider text-muted">Next →</span>
                <span className="mt-1 block font-medium">Day {next.number}: {next.title}</span>
              </Link>
            )}
          </nav>
        </article>

        <aside className="no-print hidden xl:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-1">
            <Toc headings={toc} />
          </div>
        </aside>
      </div>
    </ReaderShell>
  );
}
