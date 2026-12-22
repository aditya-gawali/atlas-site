// Copies study notes from ../Phase-*/Day-* folders into ./content (markdown + code)
// and ./public/content (images), so the site builds without the parent folder.
// Usage: npm run sync [-- <path-to-notes-root>]
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const notesRoot = resolve(process.argv[2] ?? join(root, ".."));
const SKIP = new Set(["node_modules", ".next", "package-lock.json"]);
// Never publish secrets or local data created by running the hands-on code.
const isPrivate = (name) => (name.startsWith(".env") && name !== ".env.example") || /\.(db|log)$/.test(name);

const slug = (s) => s.toLowerCase();
const phases = readdirSync(notesRoot).filter(
  (d) => /^Phase-\d+/.test(d) && statSync(join(notesRoot, d)).isDirectory(),
);

if (phases.length === 0) {
  console.error(`No Phase-* folders found in ${notesRoot}`);
  process.exit(1);
}

for (const phase of phases) {
  const phaseSlug = slug(phase);
  const src = join(notesRoot, phase);
  const contentOut = join(root, "content", phaseSlug);
  const publicOut = join(root, "public", "content", phaseSlug);
  rmSync(contentOut, { recursive: true, force: true });
  rmSync(publicOut, { recursive: true, force: true });
  mkdirSync(contentOut, { recursive: true });

  if (existsSync(join(src, "README.md"))) cpSync(join(src, "README.md"), join(contentOut, "README.md"));

  const days = readdirSync(src).filter(
    (d) => /^Day-\d+/.test(d) && statSync(join(src, d)).isDirectory(),
  );
  for (const day of days) {
    const daySlug = slug(day);
    const filter = (p) => {
      const name = p.split(/[\\/]/).pop();
      return !SKIP.has(name) && !isPrivate(name);
    };
    // markdown + code (images are served from /public instead)
    cpSync(join(src, day), join(contentOut, daySlug), {
      recursive: true,
      filter: (p) => filter(p) && !/[\\/]images([\\/]|$)/.test(p),
    });
    const img = join(src, day, "images");
    if (existsSync(img)) cpSync(img, join(publicOut, daySlug, "images"), { recursive: true });
    console.log(`synced ${phase}/${day}`);
  }
}
console.log("done.");
