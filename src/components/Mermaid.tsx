"use client";

import { useEffect, useId, useRef, useState } from "react";

// Renders a Mermaid diagram in the browser and re-renders when the site theme changes.
export default function Mermaid({ chart }: { chart: string }) {
  const id = useId().replace(/:/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const render = async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        const dark = document.documentElement.getAttribute("data-theme") === "dark";
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: dark ? "dark" : "neutral",
          fontFamily: "IBM Plex Sans, system-ui, sans-serif",
        });
        const { svg } = await mermaid.render(`m-${id}-${Date.now()}`, chart);
        if (!cancelled && ref.current) {
          ref.current.innerHTML = svg;
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not render diagram");
      }
    };

    render();
    const obs = new MutationObserver(render);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      cancelled = true;
      obs.disconnect();
    };
  }, [chart, id]);

  if (error) {
    return (
      <pre className="my-6 overflow-x-auto rounded-xl border border-line bg-sunken p-4 text-sm">
        <code>{chart}</code>
      </pre>
    );
  }
  return <div ref={ref} className="mermaid-diagram my-8 flex justify-center overflow-x-auto rounded-xl border border-line bg-surface p-4" aria-label="Diagram" />;
}
