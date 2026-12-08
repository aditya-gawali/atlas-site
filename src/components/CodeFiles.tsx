import { codeToHtml } from "shiki";
import type { CodeFile } from "@/lib/content";

// Server component: highlights each synced code file with Shiki (light + dark themes).
export default async function CodeFiles({ files }: { files: CodeFile[] }) {
  if (files.length === 0) return null;
  const rendered = await Promise.all(
    files.map(async (f) => ({
      ...f,
      html: await codeToHtml(f.source, {
        lang: f.lang,
        themes: { light: "github-light", dark: "github-dark" },
        defaultColor: false,
      }),
    })),
  );

  return (
    <section id="code" className="mt-16">
      <h2 className="font-display text-3xl font-semibold tracking-tight">Code from today</h2>
      <p className="mt-2 text-fg-2">Open a file to read it. Copy it into your own project to run it.</p>
      <div className="mt-6 space-y-3">
        {rendered.map((f, i) => (
          <details key={f.path} open={i === 0} className="code-file group overflow-hidden rounded-xl border border-line bg-surface">
            <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-medium hover:bg-sunken">
              <span className="font-mono">{f.path}</span>
              <span className="text-xs text-muted">{f.source.split("\n").length} lines</span>
            </summary>
            <div className="code-block max-h-[32rem] overflow-auto border-t border-line text-[13px]" dangerouslySetInnerHTML={{ __html: f.html }} />
          </details>
        ))}
      </div>
    </section>
  );
}
