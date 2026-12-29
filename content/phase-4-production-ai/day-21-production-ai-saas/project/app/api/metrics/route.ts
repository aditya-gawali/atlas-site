import { fail, route } from "@/lib/http";
import { metrics } from "@/lib/log";

export const GET = route("metrics", (_req, ctx) =>
  ctx.role === "owner" ? Response.json(metrics(ctx.orgId)) : fail(403, "Owners only"));
