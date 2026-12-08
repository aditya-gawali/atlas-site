# AI Engg Atlas

A static website for reading the AI Engineering study notes online: clear notes, diagrams, flashcards, code and a hands-on project, day by day.

Built with Next.js (App Router), TypeScript, Tailwind CSS and Markdown. The reading layout is inspired by documentation-style learning sites: sticky header, collapsible course menu, "On this page" table of contents, numbered figures, light / dark / sepia themes.

## Features

- Lesson pages with hero, meta chips, breadcrumb, collapsible course menu (`[` toggles it) and scroll-spy table of contents
- Numbered figures from SVG diagrams, Mermaid diagrams, callouts, syntax-highlighted code (light + dark)
- Flashcards per day: flip deck, shuffle, "review missed only", saved progress, mini quiz
- Ctrl/⌘ + K full-text search over every section and flashcard
- Reading-progress bar and "Mark as complete" (stored in your browser)
- Three reading themes and four accent colours
- Fully static export: host it anywhere

## Getting started

```bash
npm install
npm run sync      # copy the notes from ../Phase-* folders into ./content
npm run dev       # http://localhost:3000
```

```bash
npm run lint
npm run build     # static site in ./out
```

## How content works

The notes are written in the folders next to this project (`Phase-2-AI-Primitives/Day-0X-*/`). `npm run sync` copies them into:

- `content/` — `notes.md`, `flashcards.md`, code files
- `public/content/` — SVG images

Both are committed so the site builds on its own. After adding a new day, run `npm run sync` and commit the result. A new `Phase-N-*` folder with `Day-NN-*` subfolders appears on the site automatically.

## Project structure

```
scripts/sync-content.mjs   copy notes into content/
src/lib/content.ts         read days/phases, headings, read time
src/lib/flashcards.ts      parse flashcards.md
src/lib/search.ts          build the search index
src/components/            Header, ReaderShell, Toc, Markdown, Mermaid, FlashDeck, SearchDialog ...
src/app/                   home, [phase]/[day], flashcards, search-index.json
```

## Branches and versions

`develop` for day-to-day work, `main` for releases. Commit messages follow Conventional Commits and releases are tagged with SemVer. See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).
