// Model registry + cost estimation.
// FILL IN prices (USD per 1,000,000 tokens) from your provider's pricing page.
// They are 0 on purpose: prices change, so don't trust numbers copied into code.

export const MODELS = {
  fast:     { id: "gemini-3.5-flash-lite",  label: "Flash-Lite (small, fast, cheap)", inPerM: 0, outPerM: 0 },
  balanced: { id: "gemini-3.5-flash",       label: "Flash      (balanced)",           inPerM: 0, outPerM: 0 },
  smart:    { id: "gemini-3.1-pro-preview", label: "Pro        (largest, smartest)",  inPerM: 0, outPerM: 0 },
} as const;

export type ModelKey = keyof typeof MODELS;
export const isModelKey = (k: string): k is ModelKey => k in MODELS;

/** cost = input/1M * inPrice + output/1M * outPrice. Returns null while prices are unset. */
export function estimateCost(key: ModelKey, inputTokens: number, outputTokens: number): number | null {
  const m = MODELS[key];
  if (m.inPerM === 0 && m.outPerM === 0) return null;
  return (inputTokens / 1_000_000) * m.inPerM + (outputTokens / 1_000_000) * m.outPerM;
}

export const formatCost = (c: number | null) =>
  c === null ? "n/a (set prices in models.ts)" : `$${c.toFixed(5)}`;
