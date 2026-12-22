// Day 9 - Keyword (BM25), semantic (cosine) and hybrid (Reciprocal Rank Fusion) search.
import type { Item } from "./chunker.ts";
import { cosine } from "./embeddings.ts";

export type Mode = "keyword" | "semantic" | "hybrid";
export interface Hit extends Item { keyword: number; semantic: number; score: number }

const STOP = new Set("a an the is are was were be to of in on for and or i me my you your it this that with as at by do does what which how can".split(" "));
// Keep codes such as "NL-4012" as ONE token: exact codes are where keyword search shines.
const tokens = (t: string) => (t.toLowerCase().match(/[a-z0-9]+(?:[-,][a-z0-9]+)*/g) ?? []).filter((w) => !STOP.has(w));

// BM25: rewards rare query words that appear often in a chunk, adjusted for chunk length.
export function bm25(query: string, docs: string[], k1 = 1.2, b = 0.75): number[] {
  const corpus = docs.map(tokens);
  const avgLen = corpus.reduce((n, d) => n + d.length, 0) / (corpus.length || 1);
  const scores = docs.map(() => 0);
  for (const term of new Set(tokens(query))) {
    const df = corpus.filter((d) => d.includes(term)).length;
    if (!df) continue;
    const idf = Math.log(1 + (corpus.length - df + 0.5) / (df + 0.5));
    corpus.forEach((d, i) => {
      const tf = d.filter((w) => w === term).length;
      scores[i] += (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / avgLen));
    });
  }
  return scores;
}

export function search(query: string, queryVec: number[], items: Item[], mode: Mode, k = 3, minSim = 0.15): Hit[] {
  const kw = bm25(query, items.map((i) => i.indexText));
  const hits: Hit[] = items.map((item, i) => ({ ...item, keyword: kw[i], semantic: cosine(queryVec, item.embedding), score: 0 }));

  // Each ranking only contains chunks that are at least plausibly relevant.
  const lists: Hit[][] = [];
  if (mode !== "semantic") lists.push(hits.filter((h) => h.keyword > 0).sort((a, b) => b.keyword - a.keyword));
  if (mode !== "keyword") lists.push(hits.filter((h) => h.semantic >= minSim).sort((a, b) => b.semantic - a.semantic));

  // RRF: add 1 / (60 + rank) for every list a chunk appears in. Only positions matter, not raw scores.
  for (const list of lists) list.forEach((h, i) => { h.score += 1 / (60 + i + 1); });
  return hits.filter((h) => h.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
}
