// Used by Docker to check that the app and its database answer.
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET() {
  db.prepare("SELECT 1").get();
  return Response.json({ ok: true });
}
