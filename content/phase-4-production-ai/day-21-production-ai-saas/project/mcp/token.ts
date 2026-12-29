// Operator script: issue a 7-day token for one user. Anyone who can run this can already read the database.
import "dotenv/config";
import { sessionCookie } from "../lib/auth";
import { db } from "../lib/db";

const user = db.prepare("SELECT id FROM users WHERE email = ?").get((process.argv[2] ?? "").toLowerCase()) as { id: number } | undefined;
if (!user) {
  console.error("Usage: npm run mcp:token -- email-of-a-registered-user");
  process.exit(1);
}
console.log(`MCP_TOKEN=${sessionCookie(user.id).match(/session=([a-f0-9]+)/)![1]}`);
