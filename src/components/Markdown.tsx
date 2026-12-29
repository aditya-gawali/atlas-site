import { MarkdownAsync } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeAtlas from "@/lib/rehype-atlas";
import Mermaid from "./Mermaid";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Prepares a synced note for the web:
 *  - drops the H1 / goal line / prev-next line (the page header shows them)
 *  - rewrites `images/x.svg` to the public path and "Figure N — caption" into numbered <figure>s
 *  - rewrites relative links between days, flashcards and code
 */
export function prepareMarkdown(md: string, phase: string, day: string): string {
  const img = `/content/${phase}/${day}/images`;
  let s = md.replace(/\r\n/g, "\n");
  s = s.replace(/^# .*\n+/m, "");
  s = s.replace(/^🎯 \*\*Goal:\*\*.*\n+/m, "");
  s = s.replace(/^(⬅️|➡️).*$/gm, "");

  // Image + italic "Figure N — caption" -> numbered figure
  s = s.replace(
    /!\[([^\]]*)\]\(images\/([^)]+)\)\s*\n+\*Figure\s+(\d+)\s*[—–-]\s*([^*\n]+)\*/g,
    (_m, alt, file, n, cap) =>
      `\n\n<figure class="fig"><img src="${img}/${file}" alt="${esc(alt)}" loading="lazy" /><figcaption><span class="fig-label">Fig. ${n}</span>${esc(cap.trim())}</figcaption></figure>\n\n`,
  );
  // Any remaining plain images
  s = s.replace(/!\[([^\]]*)\]\(images\/([^)]+)\)/g, (_m, alt, file) => `![${alt}](${img}/${file})`);

  // Links
  s = s.replace(
    /\]\(\.\.\/(Day-\d+-[^/)]+)\/(notes|flashcards)\.md\)/g,
    (_m, folder: string, kind: string) =>
      `](/${phase}/${folder.toLowerCase()}/${kind === "flashcards" ? "flashcards/" : ""})`,
  );
  // Days in another phase: ../../Phase-N-Name/Day-XX-Name/notes.md (must run before the "../../" fallback)
  s = s.replace(
    /\]\(\.\.\/\.\.\/(Phase-\d+-[^/)]+)\/(Day-\d+-[^/)]+)\/(notes|flashcards)\.md\)/g,
    (_m, otherPhase: string, folder: string, kind: string) =>
      `](/${otherPhase.toLowerCase()}/${folder.toLowerCase()}/${kind === "flashcards" ? "flashcards/" : ""})`,
  );
  s = s.replace(/\]\(flashcards\.md\)/g, "](flashcards/)");
  s = s.replace(/\]\((?:code|project)\/[^)]*\)/g, "](#code)");
  s = s.replace(/\]\(\.\.\/\.\.\/[^)]*\)/g, "](/)");
  return s;
}

export default async function Markdown({ source }: { source: string }) {
  return (
    <div className="prose-atlas">
      <MarkdownAsync
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          rehypeRaw,
          rehypeSlug,
          rehypeAtlas,
          [
            rehypePrettyCode,
            {
              theme: { light: "github-light", dark: "github-dark" },
              keepBackground: false,
              defaultLang: "plaintext",
            },
          ],
        ]}
        components={{
          // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
          div: ({ node: _n, ...props }: any) => {
            const chart = props["data-chart"];
            return chart ? <Mermaid chart={chart} /> : <div {...props} />;
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
          table: ({ node: _n, ...props }: any) => (
            <div className="table-wrap">
              <table {...props} />
            </div>
          ),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
          a: ({ node: _n, href, ...props }: any) =>
            href?.startsWith("http") ? (
              <a href={href} target="_blank" rel="noopener noreferrer" {...props} />
            ) : (
              <a href={href} {...props} />
            ),
        }}
      >
        {source}
      </MarkdownAsync>
    </div>
  );
}
