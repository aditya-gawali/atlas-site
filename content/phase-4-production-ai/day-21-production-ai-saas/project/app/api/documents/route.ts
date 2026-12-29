import { db } from "@/lib/db";
import { fail, route } from "@/lib/http";
import { PLANS } from "@/lib/limits";
import { ingest, listDocuments } from "@/lib/rag";

const MAX_BYTES = 5 * 1024 * 1024;

export const GET = route("documents.list", (_req, ctx) => Response.json(listDocuments(ctx)));

export const POST = route("documents.upload", async (req, ctx) => {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES + 10_000) return fail(413, "Maximum size is 5 MB");
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File) || !/\.(pdf|txt|md)$/i.test(file.name)) return fail(400, "Upload a PDF, TXT or MD file");
  if (file.size > MAX_BYTES) return fail(413, "Maximum size is 5 MB");

  const { count } = db.prepare("SELECT COUNT(*) AS count FROM documents WHERE org_id = ?").get(ctx.orgId) as { count: number };
  if (count >= PLANS[ctx.plan].documents) return fail(402, "Document limit reached. Upgrade your plan.");

  const visibility = form.get("visibility") === "org" ? "org" : "private"; // private unless asked
  return Response.json({ chunks: await ingest(ctx, file, visibility) });
});
