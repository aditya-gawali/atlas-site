// Starts a Stripe Checkout session for the Pro plan. The plan changes only when the webhook confirms it.
import { fail, route } from "@/lib/http";
import { stripe } from "@/lib/stripe";

export const POST = route("billing.checkout", async (_req, ctx) => {
  if (ctx.role !== "owner") return fail(403, "Only the owner can change the plan");
  if (ctx.plan === "pro") return fail(400, "Already on Pro");
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity: 1 }],
    client_reference_id: String(ctx.orgId),
    customer_email: ctx.email,
    success_url: `${appUrl}/?upgraded=1`,
    cancel_url: appUrl,
  });
  return Response.json({ url: session.url });
});
