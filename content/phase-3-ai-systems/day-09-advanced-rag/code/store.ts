// Day 9 - SQLite store with METADATA columns, so filters run before any ranking.
import Database from "better-sqlite3";
import type { Item } from "./chunker.ts";

export interface Filter { department?: string; year?: number }

export class Store {
  private db: Database.Database;

  constructor(path: string) {
    this.db = new Database(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS chunks (
        id INTEGER PRIMARY KEY, doc TEXT, section TEXT, department TEXT, year INTEGER,
        text TEXT, index_text TEXT, embedding TEXT, embedder TEXT);
      CREATE INDEX IF NOT EXISTS idx_meta ON chunks(department, year);`);
  }

  // Simple full rebuild (Day 8 showed how to skip unchanged files with a content hash).
  replaceAll(items: Item[], embedder: string) {
    this.db.transaction(() => {
      this.db.exec("DELETE FROM chunks");
      const ins = this.db.prepare("INSERT INTO chunks VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
      for (const c of items) ins.run(c.id, c.doc, c.section, c.department, c.year, c.text, c.indexText, JSON.stringify(c.embedding), embedder);
    })();
  }

  // Filtering happens in SQL with PARAMETERS (never build SQL from user strings: Day 5).
  load(embedder: string, filter: Filter = {}): Item[] {
    const where = ["embedder = ?"];
    const params: (string | number)[] = [embedder];
    if (filter.department) { where.push("department = ?"); params.push(filter.department); }
    if (filter.year) { where.push("year = ?"); params.push(filter.year); }
    const rows = this.db.prepare(`SELECT * FROM chunks WHERE ${where.join(" AND ")}`).all(...params) as any[];
    return rows.map((r) => ({
      id: r.id, doc: r.doc, section: r.section, department: r.department, year: r.year,
      text: r.text, indexText: r.index_text, embedding: JSON.parse(r.embedding),
    }));
  }
}
