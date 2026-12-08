import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDay, getPhase, getPhases } from "@/lib/content";
import { parseFlashcards } from "@/lib/flashcards";
import Markdown from "@/components/Markdown";
import ReaderShell from "@/components/ReaderShell";
import FlashDeck from "@/components/FlashDeck";

export const dynamicParams = false;

export function generateStaticParams() {
  return getPhases().flatMap((p) =>
    p.days.filter((d) => d.hasFlashcards).map((d) => ({ phase: p.slug, day: d.slug })),
  );
}

export async function generateMetadata({ params }: PageProps<"/[phase]/[day]/flashcards">): Promise<Metadata> {
  const { phase, day } = await params;
  const page = getDay(phase, day);
  return page ? { title: `Flashcards · Day ${page.meta.number}: ${page.meta.title}` } : {};
}

export default async function FlashcardsPage({ params }: PageProps<"/[phase]/[day]/flashcards">) {
  const { phase: phaseSlug, day: daySlug } = await params;
  const phase = getPhase(phaseSlug);
  const page = getDay(phaseSlug, daySlug);
  if (!phase || !page || !page.flashcards) notFound();

  const { meta } = page;
  const deck = parseFlashcards(page.flashcards);
  if (deck.cards.length === 0) notFound();

  // Render each card's markdown on the server; the client deck only flips between them.
  const cards = await Promise.all(
    deck.cards.map(async (c) => ({
      n: c.n,
      question: <Markdown source={c.question} />,
      answer: <Markdown source={c.answer} />,
    })),
  );

  const breadcrumb = (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 whitespace-nowrap text-sm text-muted">
      <Link href="/" className="hover:text-fg">Home</Link>
      <span>/</span>
      <Link href={`/#${phase.slug}`} className="hover:text-fg">Phase {phase.number}: {phase.title}</Link>
      <span>/</span>
      <Link href={`/${phase.slug}/${daySlug}/`} className="hover:text-fg">Day {meta.number}</Link>
      <span>/</span>
      <span className="text-fg-2">Flashcards</span>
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
      <div className="mx-auto max-w-3xl">
        <header>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">Day {meta.number} · Flashcards</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">{meta.title}</h1>
          <p className="mt-3 text-fg-2">
            {deck.cards.length} cards. Say the answer out loud first, then flip. Shortcuts: <kbd className="rounded border border-line px-1.5 text-xs">Space</kbd> flip, <kbd className="rounded border border-line px-1.5 text-xs">←</kbd> <kbd className="rounded border border-line px-1.5 text-xs">→</kbd> move.
          </p>
        </header>

        <div className="mt-8">
          <FlashDeck storageKey={`atlas-cards:${phase.slug}/${daySlug}`} cards={cards} />
        </div>

        {deck.quiz && (
          <section className="mt-16">
            <h2 className="font-display text-3xl font-semibold tracking-tight">Mini quiz</h2>
            <p className="mt-2 text-fg-2">Answer in your head, then check below.</p>
            <ol className="mt-6 list-decimal space-y-3 pl-6 text-lg leading-relaxed marker:text-accent">
              {deck.quiz.questions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ol>
            <details className="mt-6 rounded-xl border border-line bg-surface p-4">
              <summary className="cursor-pointer font-semibold">Show answers</summary>
              <ol className="mt-4 list-decimal space-y-2 pl-6 marker:text-accent">
                {deck.quiz.answers.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ol>
            </details>
          </section>
        )}

        {deck.footer && <p className="mt-10 rounded-xl bg-secondary-soft p-4 text-sm text-secondary-text">{deck.footer}</p>}

        <div className="mt-10">
          <Link href={`/${phase.slug}/${daySlug}/`} className="text-sm font-medium text-accent-strong hover:underline">
            ← Back to the notes
          </Link>
        </div>
      </div>
    </ReaderShell>
  );
}
