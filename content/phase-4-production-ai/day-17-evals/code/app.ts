// Day 17 - Load the real Day 14 app code, pointed at a throwaway eval database.
import { rmSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { DOCS_DIR, PROJECT_DIR } from "./config";

export interface Source { ref: string; file: string; page: number; text: string }

export async function loadApp() {
  // Must be set BEFORE the app is imported: lib/db.ts opens the file on import.
  const dbPath = resolve(import.meta.dirname, "eval.db");
  for (const suffix of ["", "-wal", "-shm"]) rmSync(dbPath + suffix, { force: true });
  process.env.DB_PATH = dbPath;
  if (!process.env.GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY in .env");

  const load = (file: string) => import(pathToFileURL(join(PROJECT_DIR, "lib", file)).href);
  const rag = await load("rag.ts");
  const agent = await load("agent.ts");

  for (const name of await readdir(DOCS_DIR)) {
    await rag.ingest(new File([await readFile(join(DOCS_DIR, name))], name));
  }

  return {
    search: rag.search as (query: string, k?: number) => Promise<Source[]>,
    instructions: agent.instructions() as string,
    // Only the read-only search tool: an eval must never delete or remember things.
    tools: { searchDocuments: agent.tools.searchDocuments },
  };
}
