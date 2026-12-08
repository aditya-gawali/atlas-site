// Small rehype plugin:
//  - turns ```mermaid fences into <div data-chart="..."> (rendered client-side)
//  - tags blockquotes as callouts by their leading emoji (💡 tip, ⚠️ warning, 📌 note)
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Root } from "hast";

const textOf = (n: any): string =>
  n.type === "text" ? n.value : (n.children ?? []).map(textOf).join("");

function calloutKind(text: string): string {
  if (text.startsWith("⚠")) return "warn";
  if (text.startsWith("💡")) return "tip";
  if (text.startsWith("📌")) return "note";
  return "quote";
}

export default function rehypeAtlas() {
  return (tree: Root) => {
    const walk = (node: any) => {
      if (!node.children) return;
      node.children = node.children.map((child: any) => {
        if (child.type === "element" && child.tagName === "pre") {
          const code = child.children?.find((c: any) => c.tagName === "code");
          const cls = code?.properties?.className;
          if (Array.isArray(cls) && cls.includes("language-mermaid")) {
            return {
              type: "element",
              tagName: "div",
              properties: { dataChart: textOf(code).trim() },
              children: [],
            };
          }
        }
        if (child.type === "element" && child.tagName === "blockquote") {
          child.properties = {
            ...child.properties,
            className: ["callout", `callout-${calloutKind(textOf(child).trim())}`],
          };
        }
        walk(child);
        return child;
      });
    };
    walk(tree);
  };
}
