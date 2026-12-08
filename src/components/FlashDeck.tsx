"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

export interface DeckCard {
  n: number;
  question: ReactNode;
  answer: ReactNode;
}

// One-card-at-a-time deck: flip (Space/Enter), navigate (← →), mark "Got it" / "Review again".
// Progress is saved per day in localStorage.
export default function FlashDeck({ storageKey, cards }: { storageKey: string; cards: DeckCard[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<number[]>([]);
  const [onlyMissed, setOnlyMissed] = useState(false);
  const [order, setOrder] = useState<number[]>(() => cards.map((c) => c.n));

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setKnown(JSON.parse(raw));
    } catch {}
  }, [storageKey]);

  const save = (next: number[]) => {
    setKnown(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  };

  const deck = useMemo(() => {
    const byN = new Map(cards.map((c) => [c.n, c]));
    return order
      .map((n) => byN.get(n))
      .filter((c): c is DeckCard => !!c && (!onlyMissed || !known.includes(c.n)));
  }, [cards, order, onlyMissed, known]);

  const safeIndex = Math.min(index, Math.max(0, deck.length - 1));
  const card = deck[safeIndex];

  const go = useCallback(
    (d: number) => {
      setFlipped(false);
      setIndex((i) => Math.max(0, Math.min(deck.length - 1, i + d)));
    },
    [deck.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " || e.key === "Enter") {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const mark = (isKnown: boolean) => {
    if (!card) return;
    save(isKnown ? Array.from(new Set([...known, card.n])) : known.filter((n) => n !== card.n));
    if (safeIndex < deck.length - 1) go(1);
    else setFlipped(false);
  };

  const shuffle = () => {
    const a = cards.map((c) => c.n);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    setOrder(a);
    setIndex(0);
    setFlipped(false);
  };

  const pct = Math.round((known.length / cards.length) * 100);

  return (
    <div>
      {/* progress */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-fg-2">
          <strong className="text-fg">{known.length}</strong> of {cards.length} known
        </p>
        <div className="flex flex-wrap gap-2">
          <button onClick={shuffle} className="rounded-full border border-line px-3.5 py-1.5 text-xs font-medium hover:bg-surface">Shuffle</button>
          <button
            onClick={() => { setOnlyMissed((v) => !v); setIndex(0); setFlipped(false); }}
            aria-pressed={onlyMissed}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${onlyMissed ? "border-accent bg-accent-soft text-accent-strong" : "border-line hover:bg-surface"}`}
          >
            Review missed only
          </button>
          <button onClick={() => save([])} className="rounded-full border border-line px-3.5 py-1.5 text-xs font-medium hover:bg-surface">Reset</button>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} />
      </div>

      {!card ? (
        <div className="mt-8 rounded-2xl border border-line bg-surface p-10 text-center">
          <p className="font-display text-2xl font-semibold">All caught up 🎉</p>
          <p className="mt-2 text-fg-2">You have marked every card as known. Reset to practise again.</p>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            aria-label={flipped ? "Show question" : "Show answer"}
            className={`mt-6 block min-h-[20rem] w-full rounded-2xl border p-6 text-left transition-colors sm:p-10 ${
              flipped ? "border-accent-border bg-accent-soft" : "border-line bg-surface hover:border-accent"
            }`}
          >
            <span className="flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-muted">
              <span>{flipped ? "Answer" : "Question"}</span>
              <span className="font-mono">Card {card.n} · {safeIndex + 1}/{deck.length}</span>
            </span>
            <span className="mt-6 block text-xl leading-relaxed sm:text-2xl">
              {flipped ? <span className="deck-answer">{card.answer}</span> : <span className="deck-question font-display font-semibold">{card.question}</span>}
            </span>
            {!flipped && <span className="mt-8 block text-sm text-muted">Click or press Space to reveal the answer</span>}
          </button>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button onClick={() => go(-1)} disabled={safeIndex === 0} className="rounded-full border border-line px-4 py-2 text-sm hover:bg-surface disabled:opacity-40">← Prev</button>
              <button onClick={() => go(1)} disabled={safeIndex >= deck.length - 1} className="rounded-full border border-line px-4 py-2 text-sm hover:bg-surface disabled:opacity-40">Next →</button>
            </div>
            <div className="flex gap-2">
              <button onClick={() => mark(false)} className="rounded-full border border-secondary px-4 py-2 text-sm font-medium text-secondary-text hover:bg-secondary-soft">Review again</button>
              <button onClick={() => mark(true)} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-[var(--background)] hover:opacity-90">Got it ✓</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
