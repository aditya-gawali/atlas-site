// Stripe calls this. The signature check is the authentication: never trust an unsigned event.
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { log } from "@/lib/log";
import { stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(
      await req.text(), // the raw body, exactly as sent
      req.headers.get("stripe-signature") ?? "",
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (e) {
    log("warn", "webhook rejected", { error: String(e) });
    return new Response("Invalid signature", { status: 400 });
  }

  if (event.type === "checkout.session.completed" && event.data.object.payment_status === "paid") {
    const s = event.data.object;
    db.prepare("UPDATE orgs SET plan = 'pro', stripe_customer = ? WHERE id = ?").run(String(s.customer), Number(s.client_reference_id));
  }
  if (event.type === "customer.subscription.deleted") {
    db.prepare("UPDATE orgs SET plan = 'free' WHERE stripe_customer = ?").run(String(event.data.object.customer));
  }
  return Response.json({ received: true });
}
