// Backend API for document ingestion.
import { listDocuments } from "@/lib/db";
import { ingest } from "@/lib/rag";

const MAX_BYTES = 5 * 1024 * 1024;

export async function GET() {
  return Response.json(listDocuments());
}

export async function POST(req: Request) {
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file" }, { status: 400 });
  if (!/\.(pdf|txt|md)$/i.test(file.name)) return Response.json({ error: "Use a PDF, TXT or MD file" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Maximum size is 5 MB" }, { status: 400 });
  try {
    return Response.json({ chunks: await ingest(file) });
  } catch (e) {
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
