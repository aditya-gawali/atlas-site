// Day 17 - Retrieval quality: Hit@k, Recall@k and MRR. No answer model involved.
import { pathToFileURL } from "node:url";
import { loadApp, type Source } from "./app";
import { loadDataset, normalise } from "./config";

export interface RetrievalRow { id: string; rank: number; recall3: number } // rank 0 = not found

export async function evalRetrieval(search: (q: string, k?: number) => Promise<Source[]>) {
  const rows: RetrievalRow[] = [];
  for (const c of loadDataset().filter((x) => x.answerable)) {
    const hits = (await search(c.question, 5)).map((s) => normalise(s.text));
    const evidence = c.evidence.map(normalise);
    const rank = hits.findIndex((text) => evidence.some((e) => text.includes(e))) + 1;
    const found = evidence.filter((e) => hits.slice(0, 3).some((text) => text.includes(e))).length;
    rows.push({ id: c.id, rank, recall3: found / evidence.length });
  }
  const mean = (f: (r: RetrievalRow) => number) => rows.reduce((sum, r) => sum + f(r), 0) / rows.length;
  return {
    hit1: mean((r) => (r.rank === 1 ? 1 : 0)),
    hit3: mean((r) => (r.rank >= 1 && r.rank <= 3 ? 1 : 0)),
    recall3: mean((r) => r.recall3),
    mrr: mean((r) => (r.rank ? 1 / r.rank : 0)),
    rows,
  };
}

// Run directly: npm run retrieval
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { search } = await loadApp();
  const { rows, ...summary } = await evalRetrieval(search);
  console.table(summary);
  console.log("Missed in top 3:", rows.filter((r) => !r.rank || r.rank > 3).map((r) => r.id));
}
