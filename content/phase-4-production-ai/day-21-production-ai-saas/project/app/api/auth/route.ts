import { z } from "zod";
import { endSession, getContext, register, sessionCookie, verifyLogin } from "@/lib/auth";
import { fail, sameOrigin } from "@/lib/http";
import { allow, getUsage, PLANS } from "@/lib/limits";
import { log } from "@/lib/log";

const Body = z.object({
  action: z.enum(["register", "login", "logout"]),
  email: z.string().email().max(200).transform((e) => e.toLowerCase()).optional(),
  password: z.string().min(10).max(200).optional(),
  workspace: z.string().min(1).max(80).optional(),
});

export async function GET(req: Request) {
  const ctx = getContext(req);
  if (!ctx) return fail(401, "Signed out");
  return Response.json({ email: ctx.email, role: ctx.role, plan: ctx.plan, usage: getUsage(ctx.orgId), limits: PLANS[ctx.plan] });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "Cross-site request blocked");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Check the email and use a password of at least 10 characters");
  const { action, email, password, workspace } = parsed.data;

  let userId: number | null = null;
  if (action === "logout") endSession(req);
  else {
    if (!email || !password) return fail(400, "Email and password are required");
    // Two limits: per account (guessing one password) and overall (trying many accounts).
    if (!allow(`auth:${email}`, 5) || !allow("auth:all", 60)) return fail(429, "Too many attempts, wait a minute");
    if (action === "login") userId = verifyLogin(email, password);
    else {
      try { userId = register(email, password, workspace ?? "My workspace"); }
      catch (e) { log("warn", "registration failed", { error: String(e) }); return fail(400, "Could not register with these details"); }
    }
    if (userId === null) return fail(401, "Wrong email or password");
  }
  return Response.json({ ok: true }, { headers: { "Set-Cookie": sessionCookie(userId) } });
}
