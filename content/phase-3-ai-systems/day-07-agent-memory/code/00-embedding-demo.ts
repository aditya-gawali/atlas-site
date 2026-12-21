// Day 7 - See embeddings and cosine similarity with your own eyes:  npx tsx 00-embedding-demo.ts
import { cosine, getEmbedder } from "./embeddings.ts";

const embedder = getEmbedder();
const sentences = [
  "I love programming in TypeScript",
  "TypeScript is my favourite language to code in",
  "My dog needs a walk every morning",
  "The puppy wants to go outside",
  "Quarterly revenue grew by ten percent",
];

const vectors = await embedder.embed(sentences);
console.log(`embedder: ${embedder.name} | dimensions: ${vectors[0].length}`);
console.log("first 6 numbers of sentence 1:", vectors[0].slice(0, 6).map((x) => x.toFixed(3)).join(", "), "...\n");

console.log("Cosine similarity matrix (rows and columns are sentences 1-5):");
vectors.forEach((a, i) => console.log(`${i + 1}: ` + vectors.map((b) => cosine(a, b).toFixed(2).padStart(5)).join(" ")));
sentences.forEach((s, i) => console.log(`  ${i + 1} = ${s}`));

// EXPECT: 1~2 and 3~4 should be the most similar pairs.
// With the toy embedder 1~2 is fine (shared words) but 3~4 ("dog" vs "puppy") is NOT:
// it only sees words. Set VOYAGE_API_KEY and run again to see real semantic similarity.
