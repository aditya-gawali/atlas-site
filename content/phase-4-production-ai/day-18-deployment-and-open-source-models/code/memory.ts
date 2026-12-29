// Day 18 - Rough memory estimate. No packages or API key needed.
// Usage: npm run memory -- <billions of parameters> <bits> <context tokens> [users]
//   e.g. npm run memory -- 8 4 8192 1
const [billions = 8, bits = 4, context = 8192, users = 1] = process.argv.slice(2).map(Number);

// Model shape. These are example values for an 8B-class model: read the real ones
// from the model's config.json on Hugging Face.
const LAYERS = 32;
const KV_HEADS = 8;
const HEAD_DIM = 128;
const CACHE_BYTES = 2; // 16-bit cache values
const OVERHEAD = 1.15; // runtime buffers, very rough

const GB = 1e9;
const weights = (billions * 1e9 * bits) / 8 / GB;
// Keys AND values (the 2), for every layer, for every token of every user.
const cache = (2 * LAYERS * KV_HEADS * HEAD_DIM * CACHE_BYTES * context * users) / GB;
const total = (weights + cache) * OVERHEAD;

console.log(`${billions}B parameters at ${bits}-bit, ${context} tokens, ${users} user(s)`);
console.log(`weights: ${weights.toFixed(1)} GB`);
console.log(`KV cache: ${cache.toFixed(1)} GB`);
console.log(`estimated total: ${total.toFixed(1)} GB`);
console.log("An estimate only. Check the real figure with `ollama ps`.");
