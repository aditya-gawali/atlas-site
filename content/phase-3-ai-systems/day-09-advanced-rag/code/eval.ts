// Day 9 - Retrieval evaluation: compare search modes and chunk sizes with Hit@1, Hit@3 and MRR.
// Usage: npx tsx eval.ts            (embedding calls only; none with EMBEDDER=toy)
//        npx tsx eval.ts --rerank   (adds hybrid+rerank; calls Gemini once per question)
import { loadItems, type Item } from "./chunker.ts";
import { getEmbedder } from "./embeddings.ts";
import { search, type Mode } from "./search.ts";

// Golden set: a question, the file that answers it, and text the right chunk must contain.
const golden = [
  { q: "How many days of annual leave do I get?", doc: "leave-policy-2025.md", answer: "24 days", year: 2025 },
  { q: "How many unused leave days can I carry over?", doc: "leave-policy-2025.md", answer: "8 unused days", year: 2025 },
  { q: "What is the nightly hotel limit in metro cities?", doc: "expense-policy.md", answer: "8,000 INR" },
  { q: "What is the daily food allowance when travelling?", doc: "expense-policy.md", answer: "1,500 INR" },
  { q: "VPN shows error NL-4012", doc: "it-security.md", answer: "NL-4012" },
  { q: "How long must my password be?", doc: "it-security.md", answer: "12 characters" },
  { q: "My laptop was stolen, what should I do?", doc: "it-security.md", answer: "within 1 hour" },
];

const embedder = getEmbedder();
const queryVecs = await embedder.embed(golden.map((g) => g.q));
const useRerank = process.argv.includes("--rerank");

async function score(items: Item[], mode: Mode, withRerank = false) {
  let hit1 = 0, hit3 = 0, mrr = 0, chars = 0;
  for (const [i, g] of golden.entries()) {
    const pool = items.filter((c) => !g.year || c.year === g.year); // same metadata filter a user would apply
    let hits = search(g.q, queryVecs[i], pool, mode, withRerank ? 10 : 3);
    if (withRerank) hits = await (await import("./llm-steps.ts")).rerank(g.q, hits, 3);
    const rank = hits.findIndex((h) => h.doc === g.doc && h.text.includes(g.answer)) + 1; // 0 = missed
    if (rank === 1) hit1++;
    if (rank > 0) { hit3++; mrr += 1 / rank; }
    chars += hits.reduce((n, h) => n + h.text.length, 0);
  }
  const n = golden.length;
  return { "hit@1": (hit1 / n).toFixed(2), "hit@3": (hit3 / n).toFixed(2), MRR: (mrr / n).toFixed(2), "avg context chars": Math.round(chars / n) };
}

console.log(`embedder=${embedder.name}  questions=${golden.length}\n\nSEARCH MODES (chunk size 400, overlap 60)`);
const base = await loadItems("docs", embedder, 400, 60);
const modes: Record<string, object> = {};
for (const mode of ["keyword", "semantic", "hybrid"] as Mode[]) modes[mode] = await score(base, mode);
if (useRerank) modes["hybrid+rerank"] = await score(base, "hybrid", true);
console.table(modes);

console.log("CHUNK-SIZE SWEEP (hybrid)");
const sweep: Record<string, object> = {};
for (const [size, overlap] of [[80, 0], [80, 30], [200, 40], [400, 60], [1000, 0]]) {
  const items = await loadItems("docs", embedder, size, overlap);
  sweep[`size=${size} overlap=${overlap}`] = { chunks: items.length, ...(await score(items, "hybrid")) };
}
console.table(sweep);
