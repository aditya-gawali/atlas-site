"use client";

import { useMemo, useSyncExternalStore } from "react";

// "Completed days" live in localStorage; every component using the hook stays in sync.
const KEY = "atlas-done";
const EVT = "atlas-progress";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVT, cb);
  };
}
const snapshot = () => localStorage.getItem(KEY) ?? "[]";

/** ids look like "phase-2-ai-primitives/day-01-llm-fundamentals" */
export function useCompleted(): string[] {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return useMemo(() => {
    try {
      const v = JSON.parse(raw);
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }, [raw]);
}

export function toggleCompleted(id: string) {
  let list: string[] = [];
  try {
    list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {}
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVT));
}
