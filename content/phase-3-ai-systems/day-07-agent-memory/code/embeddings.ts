// Day 7 - Embeddings: turn text into vectors so we can compare texts numerically.
// Two options:
//   1) geminiEmbedder - real semantic embeddings (default)
//   2) toyEmbedder    - set EMBEDDER=toy: offline and free, but LEXICAL (shared words), not semantic
import { createGoogleClient } from "./gemini.ts"; // also loads .env

export interface Embedder { name: string; embed(texts: string[]): Promise<number[][]> }

const DIM = 256;
const STOP = new Set("a an the is are was were be to of in on for and or i me my you your it this that with as at by do does what which how".split(" "));

function fnv(s: string): number { // tiny string hash -> bucket number
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// TOY: hashes each word (and its 3-letter pieces) into 256 buckets, then normalises to length 1.
// "TypeScript" and "typescript" match, "prefers" ~ "prefer", but "dog" and "puppy" look unrelated.
export const toyEmbedder: Embedder = {
  name: "toy-hash-256",
  async embed(texts) {
    return texts.map((t) => {
      const v = new Array<number>(DIM).fill(0);
      for (const raw of t.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
        if (STOP.has(raw)) continue;
        const w = raw.replace(/(ing|ed|es|s)$/, ""); // crude stemming
        v[fnv(w) % DIM] += 1;
        for (let i = 0; i + 3 <= w.length; i++) v[fnv("#" + w.slice(i, i + 3)) % DIM] += 0.3;
      }
      const norm = Math.hypot(...v) || 1;
      return v.map((x) => x / norm);
    });
  },
};

// REAL: Gemini embeddings (check the Gemini API docs for current model names and batch limits).
function geminiEmbedder(): Embedder {
  const ai = createGoogleClient();
  const model = process.env.GEMINI_EMBED_MODEL ?? "gemini-embedding-001";
  return {
    name: `gemini:${model}`,
    async embed(texts) {
      const res = await ai.models.embedContent({ model, contents: texts, config: { outputDimensionality: 768 } });
      const vectors = res.embeddings?.map((e) => e.values ?? []) ?? [];
      if (vectors.length !== texts.length) throw new Error("Embedding API returned an unexpected number of vectors.");
      return vectors;
    },
  };
}

export function getEmbedder(): Embedder {
  return process.env.EMBEDDER === "toy" ? toyEmbedder : geminiEmbedder();
}

// Cosine similarity: 1 = same direction (same meaning), 0 = unrelated, -1 = opposite.
export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}
