// Day 7 - Interactive chat that REMEMBERS across runs.  Start:  npx tsx chat.ts
// Commands: /memories  /forget <id>  /new (clear the chat log, keep facts)  /quit
import readline from "node:readline/promises";
import { chat } from "./agent.ts";
import { getEmbedder } from "./embeddings.ts";
import { MemoryStore } from "./memory-store.ts";

const embedder = getEmbedder();
const store = new MemoryStore(process.env.MEMORY_DB ?? "memory.db", embedder);
console.log(`Memory agent ready. embedder=${embedder.name}. Type /quit to exit.\n`);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

while (true) {
  const line = (await rl.question("you> ")).trim();
  if (!line) continue;
  if (line === "/quit") break;

  if (line === "/memories") { console.table(store.list()); continue; }
  if (line.startsWith("/forget ")) {
    console.log(store.forget(Number(line.slice(8))) ? "forgotten." : "no such memory id.");
    continue;
  }
  if (line === "/new") { store.clearMessages(); console.log("chat log cleared (facts are kept)."); continue; }

  try {
    console.log("\nagent>", await chat(store, line), "\n");
  } catch (e) {
    console.log("error:", (e as Error).message, "\n"); // e.g. missing API key or embedding API failure
  }
}
rl.close();

// TRY: tell it your name and a preference, /quit, start again, and ask "what do you know about me?"
// TRY: /new then ask again: the chat log is gone but long-term facts survive.
