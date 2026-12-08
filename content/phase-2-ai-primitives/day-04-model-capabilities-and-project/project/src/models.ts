// Model registry + cost estimation.
// FILL IN prices (USD per 1,000,000 tokens) from your provider's pricing page.
// They are 0 on purpose: prices change, so don't trust numbers copied into code.

export const MODELS = {
  fast:     { id: "claude-haiku-5-5",  label: "Haiku 5.5  (small, fast, cheap)", inPerM: 0, outPerM: 0 },
  balanced: { id: "claude-sonnet-5-5", label: "Sonnet 5.5 (balanced)",           inPerM: 0, outPerM: 0 },
  smart:    { id: "claude-opus-5-5",   label: "Opus 5.5   (largest, smartest)",  inPerM: 0, outPerM: 0 },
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
