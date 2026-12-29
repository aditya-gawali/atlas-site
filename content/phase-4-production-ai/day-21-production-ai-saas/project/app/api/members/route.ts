// Owners add teammates to their own workspace. (A real product would email an invitation link.)
import { z } from "zod";
import { addUser } from "@/lib/auth";
import { fail, route } from "@/lib/http";

const Body = z.object({ email: z.string().email().transform((e) => e.toLowerCase()), password: z.string().min(10).max(200) });

export const POST = route("members.add", async (req, ctx) => {
  if (ctx.role !== "owner") return fail(403, "Only the owner can add members");
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail(400, "Use a valid email and a password of at least 10 characters");
  try { addUser(ctx.orgId, body.data.email, body.data.password, "member"); }
  catch { return fail(400, "Could not add this member"); }
  return Response.json({ ok: true });
});
