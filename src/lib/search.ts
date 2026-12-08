import GithubSlugger from "github-slugger";
import { getDay, getPhases, plainText } from "./content";
import { parseFlashcards } from "./flashcards";

export interface SearchEntry {
  href: string;
  /** "Day 1 · LLM Fundamentals" */
  day: string;
  heading: string;
  text: string;
  kind: "note" | "card";
}

/** Markdown -> plain text for indexing and snippets. */
function toPlain(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/^\s*\|?[-:| ]{3,}\|?\s*$/gm, " ")
    .replace(/\|/g, " ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** One entry per ## / ### section of every note, plus one per flashcard question. */
export function buildSearchIndex(): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const phase of getPhases()) {
    for (const meta of phase.days) {
      const page = getDay(phase.slug, meta.slug);
      if (!page) continue;
      const dayLabel = `Day ${meta.number} · ${meta.title}`;
      const base = `/${phase.slug}/${meta.slug}/`;

      // sections
      const slugger = new GithubSlugger();
      let fenced = false;
      let current: { id: string; heading: string; body: string[] } | null = null;
      const flush = () => {
        if (current && current.id) {
          entries.push({
            href: `${base}#${current.id}`,
            day: dayLabel,
            heading: current.heading,
            text: toPlain(current.body.join("\n")).slice(0, 900),
            kind: "note",
          });
        }
      };
      for (const line of page.notes.split(/\r?\n/)) {
        if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
        const m = !fenced ? /^(#{1,3})\s+(.+?)\s*#*$/.exec(line) : null;
        if (m) {
          const heading = plainText(m[2]);
          const id = slugger.slug(heading);
          if (m[1].length === 1) continue; // page title
          flush();
          current = { id, heading, body: [] };
        } else if (current) {
          current.body.push(line);
        }
      }
      flush();

      // flashcards
      for (const c of parseFlashcards(page.flashcards).cards) {
        entries.push({
          href: `${base}flashcards/`,
          day: dayLabel,
          heading: plainText(c.question),
          text: toPlain(c.answer).slice(0, 500),
          kind: "card",
        });
      }
    }
  }
  return entries;
}
