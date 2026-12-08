import { buildSearchIndex } from "@/lib/search";

export const dynamic = "force-static";

// Emitted at build time as /search-index.json and fetched on first search.
export function GET() {
  return Response.json(buildSearchIndex());
}
