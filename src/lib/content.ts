import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import GithubSlugger from "github-slugger";

// Content is synced into ./content by `npm run sync` (see scripts/sync-content.mjs).
const CONTENT_DIR = join(process.cwd(), "content");

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface CodeFile {
  /** path relative to the day folder, e.g. "code/01-hello.ts" */
  path: string;
  lang: string;
  source: string;
}

export interface DayMeta {
  phaseSlug: string;
  slug: string;
  number: number;
  title: string;
  goal: string;
  minutes: number;
  headings: Heading[];
  hasFlashcards: boolean;
  cardCount: number;
  codeFileCount: number;
}

export interface PhaseMeta {
  slug: string;
  number: number;
  title: string;
  objective: string;
  days: DayMeta[];
}

/** Strip inline markdown so heading text matches what rehype-slug will see. */
export function plainText(md: string): string {
  return md
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_]/g, "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

/** Extract ## / ### headings, ignoring fenced code blocks. IDs follow github-slugger like rehype-slug. */
export function extractHeadings(markdown: string): Heading[] {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  let fenced = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) continue;
    const m = /^(#{1,3})\s+(.+?)\s*#*$/.exec(line);
    if (!m) continue;
    const text = plainText(m[2]);
    const id = slugger.slug(text); // keep slug counter in sync even for h1
    if (m[1].length > 1) headings.push({ id, text, level: m[1].length as 2 | 3 });
  }
  return headings;
}

export function readingMinutes(markdown: string): number {
  const prose = markdown.replace(/```[\s\S]*?```/g, " ");
  const words = prose.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

const read = (p: string) => readFileSync(p, "utf8");
const dirs = (p: string) =>
  existsSync(p) ? readdirSync(p).filter((d) => statSync(join(p, d)).isDirectory()) : [];

function buildDay(phaseSlug: string, slug: string): DayMeta {
  const dir = join(CONTENT_DIR, phaseSlug, slug);
  const notes = read(join(dir, "notes.md"));
  const h1 = /^#\s+(.+)$/m.exec(notes)?.[1] ?? slug;
  const number = Number(/day-0*(\d+)/.exec(slug)?.[1] ?? 0);
  const title = plainText(h1).replace(/^Day\s*\d+\s*[—–-]\s*/i, "");
  const goal = /\*\*Goal:\*\*\s*(.+)/.exec(notes)?.[1]?.trim() ?? "";
  const cardsPath = join(dir, "flashcards.md");
  const cards = existsSync(cardsPath) ? read(cardsPath) : "";
  const codeFiles: CodeFile[] = [];
  collectCode(join(dir, "code"), "code", codeFiles);
  collectCode(join(dir, "project"), "project", codeFiles);
  return {
    phaseSlug,
    slug,
    number,
    title,
    goal: plainText(goal),
    minutes: readingMinutes(notes),
    headings: extractHeadings(notes),
    hasFlashcards: cards.length > 0,
    cardCount: (cards.match(/^###\s+\d+\./gm) ?? []).length,
    codeFileCount: codeFiles.length,
  };
}

export function getPhases(): PhaseMeta[] {
  return dirs(CONTENT_DIR)
    .sort()
    .map((slug, index) => {
      const readme = existsSync(join(CONTENT_DIR, slug, "README.md"))
        ? read(join(CONTENT_DIR, slug, "README.md"))
        : "";
      const h1 = /^#\s+(.+)$/m.exec(readme)?.[1] ?? slug;
      // Shown as 1, 2, 3 in the UI. Folder names and URLs keep the roadmap numbers (phase-2-…).
      const number = index + 1;
      const title = plainText(h1)
        .replace(/^Phase\s*\d+\s*[—–-]\s*/i, "")
        .replace(/\s*\(.*\)\s*$/, "");
      const objective = plainText(/\*\*Objective:\*\*\s*(.+)/.exec(readme)?.[1] ?? "");
      const days = dirs(join(CONTENT_DIR, slug))
        .filter((d) => /^day-\d+/.test(d))
        .sort()
        .map((d) => buildDay(slug, d));
      return { slug, number, title, objective, days };
    });
}

export function getPhase(slug: string): PhaseMeta | undefined {
  return getPhases().find((p) => p.slug === slug);
}

export interface DayPage {
  meta: DayMeta;
  notes: string;
  flashcards: string;
  codeFiles: CodeFile[];
  prev?: DayMeta;
  next?: DayMeta;
}

const LANG: Record<string, string> = { ts: "ts", tsx: "tsx", js: "js", mjs: "js", json: "json", md: "md" };

function collectCode(dir: string, base: string, out: CodeFile[]) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) collectCode(full, `${base}/${name}`, out);
    else {
      const ext = name.split(".").pop() ?? "";
      if (ext in LANG) out.push({ path: `${base}/${name}`, lang: LANG[ext], source: read(full) });
    }
  }
}

export function getDay(phaseSlug: string, daySlug: string): DayPage | undefined {
  const phase = getPhase(phaseSlug);
  const i = phase?.days.findIndex((d) => d.slug === daySlug) ?? -1;
  if (!phase || i < 0) return undefined;
  const dir = join(CONTENT_DIR, phaseSlug, daySlug);
  const codeFiles: CodeFile[] = [];
  collectCode(join(dir, "code"), "code", codeFiles);
  collectCode(join(dir, "project"), "project", codeFiles);
  const fc = join(dir, "flashcards.md");
  return {
    meta: phase.days[i],
    notes: read(join(dir, "notes.md")),
    flashcards: existsSync(fc) ? read(fc) : "",
    codeFiles,
    prev: phase.days[i - 1],
    next: phase.days[i + 1],
  };
}
