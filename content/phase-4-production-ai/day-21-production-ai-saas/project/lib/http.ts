// One wrapper for every private route: CSRF check, auth, rate limit, errors, logs and latency.
import { getContext, type Ctx } from "./auth";
import { allow } from "./limits";
import { log, record } from "./log";

export const fail = (status: number, error: string) => Response.json({ error }, { status });

export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return req.method === "GET" || !origin || new URL(origin).host === req.headers.get("host");
}

export function route(name: string, handler: (req: Request, ctx: Ctx) => Promise<Response> | Response) {
  return async (req: Request) => {
    const start = Date.now();
    let ctx: Ctx | null = null;
    let res: Response;
    try {
      ctx = getContext(req);
      if (!sameOrigin(req)) res = fail(403, "Cross-site request blocked");
      else if (!ctx) res = fail(401, "Please sign in");
      else if (!allow(`user:${ctx.userId}`, 30)) res = fail(429, "Too many requests, wait a minute");
      else res = await handler(req, ctx);
    } catch (error) {
      log("error", `${name} failed`, { error: String(error) });
      res = fail(500, "Something went wrong"); // never send internal details to the client
    }
    record({ orgId: ctx?.orgId, route: name, status: res.status, ms: Date.now() - start });
    return res;
  };
}
