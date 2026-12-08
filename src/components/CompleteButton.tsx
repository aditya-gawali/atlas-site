"use client";

import { toggleCompleted, useCompleted } from "@/lib/progress";

export default function CompleteButton({ id }: { id: string }) {
  const done = useCompleted().includes(id);
  return (
    <button
      type="button"
      onClick={() => toggleCompleted(id)}
      aria-pressed={done}
      className={`no-print rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
        done
          ? "border-[var(--success)] bg-[var(--success)] text-[var(--background)]"
          : "border-line bg-raised text-fg-2 hover:border-accent hover:text-accent-strong"
      }`}
    >
      {done ? "✓ Completed" : "Mark as complete"}
    </button>
  );
}
