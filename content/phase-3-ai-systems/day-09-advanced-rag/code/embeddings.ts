// Day 9 - Embeddings (same helper as Days 7-8, copied so this folder runs on its own).
//   1) geminiEmbedder - real semantic embeddings (default)
//   2) toyEmbedder    - set EMBEDDER=toy: offline and free, but LEXICAL (shared words), not semantic
import { createGoogleClient } from "./gemini.ts"; // also loads .env

export interface Embedder { name: string; embed(texts: string[]): Promise<number[][]> }

const DIM = 256;
const STOP = new Set("a an the is are was were be to of in on for and or i me my you your it this that with as at by do does what which how can".split(" "));

function fnv(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const toyEmbedder: Embedder = {
  name: "toy-hash-256",
  async embed(texts) {
    return texts.map((t) => {
      const v = new Array<number>(DIM).fill(0);
      for (const raw of t.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
        if (STOP.has(raw)) continue;
        const w = raw.replace(/(ing|ed|es|s)$/, "");
        v[fnv(w) % DIM] += 1;
        for (let i = 0; i + 3 <= w.length; i++) v[fnv("#" + w.slice(i, i + 3)) % DIM] += 0.3;
      }
      const norm = Math.hypot(...v) || 1;
      return v.map((x) => x / norm);
    });
  },
};

// REAL: Gemini embeddings. Sent in batches because the API limits how many texts fit in one request.
function geminiEmbedder(): Embedder {
  const ai = createGoogleClient();
  const model = process.env.GEMINI_EMBED_MODEL ?? "gemini-embedding-001";
  return {
    name: `gemini:${model}`,
    async embed(texts) {
      const vectors: number[][] = [];
      for (let i = 0; i < texts.length; i += 32) {
        const res = await ai.models.embedContent({ model, contents: texts.slice(i, i + 32), config: { outputDimensionality: 768 } });
        vectors.push(...(res.embeddings?.map((e) => e.values ?? []) ?? []));
      }
      if (vectors.length !== texts.length) throw new Error("Embedding API returned an unexpected number of vectors.");
      return vectors;
    },
  };
}

export function getEmbedder(): Embedder {
  return process.env.EMBEDDER === "toy" ? toyEmbedder : geminiEmbedder();
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}
