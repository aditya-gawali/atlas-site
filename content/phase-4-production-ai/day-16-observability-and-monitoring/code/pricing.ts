// Day 16 - PRICING: fill in from your provider's pricing page. Prices change, so none are guessed here.
// Unit: your currency per 1,000,000 tokens. Leave null if unknown.
export const PRICING: Record<string, { input: number | null; output: number | null }> = {
  "gemini-3.5-flash-lite": { input: null, output: null },
};

export function cost(model: string, inputTokens: number, outputTokens: number): number | null {
  const price = PRICING[model];
  if (price?.input == null || price.output == null) return null;
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}
