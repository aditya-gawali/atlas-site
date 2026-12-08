export interface Card {
  n: number;
  question: string;
  answer: string;
}

export interface Quiz {
  questions: string[];
  answers: string[];
}

export interface ParsedDeck {
  cards: Card[];
  quiz: Quiz | null;
  /** closing line, e.g. the spaced-repetition note */
  footer: string;
}

const numbered = (block: string): string[] =>
  block
    .split("\n")
    .map((l) => /^\s*\d+\.\s+(.*)$/.exec(l)?.[1]?.trim())
    .filter((x): x is string => !!x);

/**
 * Parses a synced flashcards.md:
 *   ### N. Question
 *   <details><summary>Show answer</summary> ...answer... </details>
 * plus an optional "Mini quiz" section with a collapsed answer list.
 */
export function parseFlashcards(md: string): ParsedDeck {
  const text = md.replace(/\r\n/g, "\n");
  const cards: Card[] = [];
  const re = /^###\s+(\d+)\.\s+(.+)\n<details><summary>[^<]*<\/summary>\s*\n([\s\S]*?)\n<\/details>/gm;
  for (const m of text.matchAll(re)) {
    cards.push({ n: Number(m[1]), question: m[2].trim(), answer: m[3].trim() });
  }

  let quiz: Quiz | null = null;
  const quizStart = text.search(/^##\s+.*Mini quiz/im);
  if (quizStart >= 0) {
    const section = text.slice(quizStart);
    const detailsAt = section.indexOf("<details>");
    const before = detailsAt >= 0 ? section.slice(0, detailsAt) : section;
    const inner = /<details>[\s\S]*?<\/summary>([\s\S]*?)<\/details>/.exec(section)?.[1] ?? "";
    const questions = numbered(before);
    if (questions.length) quiz = { questions, answers: numbered(inner) };
  }

  const footer = /🔁[^\n]*/.exec(text)?.[0]?.replace(/\*\*/g, "") ?? "";
  return { cards, quiz, footer };
}
