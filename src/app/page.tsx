import Link from "next/link";
import { getPhases } from "@/lib/content";

// Temporary page: proves the content loader works. Replaced by the real home page later.
export default function Home() {
  const phases = getPhases();
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">AI Engg Atlas</h1>
      {phases.map((p) => (
        <section key={p.slug} className="mt-8">
          <h2 className="text-xl font-semibold">
            Phase {p.number} · {p.title}
          </h2>
          <p className="text-fg-2">{p.objective}</p>
          <ul className="mt-3 space-y-2">
            {p.days.map((d) => (
              <li key={d.slug} className="rounded-lg border border-line bg-surface p-3">
                <Link className="font-semibold hover:text-accent" href={`/${p.slug}/${d.slug}/`}>Day {d.number}: {d.title}</Link>
                <div className="text-sm text-muted">
                  {d.minutes} min read · {d.headings.length} sections · {d.cardCount} flashcards · {d.codeFileCount} code files
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
