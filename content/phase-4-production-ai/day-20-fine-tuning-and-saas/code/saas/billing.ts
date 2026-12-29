// Stripe subscriptions in TEST MODE. Card details are typed on Stripe's page, never in this app.
import Stripe from "stripe";
import { HttpError } from "./auth.js";
import { db } from "./db.js";

function env(name: string) {
  const value = process.env[name];
  if (!value || value.endsWith("replace_me")) throw new HttpError(503, `Billing is not configured: set ${name}`);
  return value;
}

function client() {
  const key = env("STRIPE_SECRET_KEY");
  if (!/^(sk|rk)_test_/.test(key)) throw new Error("This learning app accepts Stripe TEST keys only");
  return new Stripe(key);
}

const appUrl = () => process.env.APP_URL ?? "http://localhost:3000";
type Org = { id: number; stripe_customer_id: string | null; plan: string };
const getOrg = (id: number) => db.prepare("SELECT id, stripe_customer_id, plan FROM orgs WHERE id = ?").get(id) as Org;

export async function checkoutUrl(orgId: number, plan: string) {
  if (plan !== "pro" && plan !== "business") throw new HttpError(400, "Plan must be pro or business");
  const org = getOrg(orgId);
  if (org.plan !== "free") throw new HttpError(409, "Already subscribed. Use the billing portal to change plans.");
  const session = await client().checkout.sessions.create({
    mode: "subscription",
    // The browser sends a plan NAME; the server picks the price.
    line_items: [{ price: env(plan === "pro" ? "STRIPE_PRICE_PRO" : "STRIPE_PRICE_BUSINESS"), quantity: 1 }],
    client_reference_id: String(org.id),
    ...(org.stripe_customer_id ? { customer: org.stripe_customer_id } : {}),
    success_url: `${appUrl()}/billing/done`,
    cancel_url: `${appUrl()}/billing/cancelled`,
  });
  return session.url;
}

export async function portalUrl(orgId: number) {
  const customer = getOrg(orgId).stripe_customer_id;
  if (!customer) throw new HttpError(400, "No billing account yet");
  return (await client().billingPortal.sessions.create({ customer, return_url: appUrl() })).url;
}

// Events can arrive twice or out of order, so we fetch the CURRENT subscription from Stripe.
async function syncSubscription(stripe: Stripe, subscriptionId: string, orgId?: number) {
  const sub = await stripe.subscriptions.retrieve(subscriptionId);
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  if (orgId) db.prepare("UPDATE orgs SET stripe_customer_id = ? WHERE id = ?").run(customer, orgId);
  const price = sub.items.data[0]?.price.id;
  const paid = sub.status === "active" || sub.status === "trialing";
  const plan = !paid ? "free" : price === process.env.STRIPE_PRICE_BUSINESS ? "business" : price === process.env.STRIPE_PRICE_PRO ? "pro" : "free";
  db.prepare("UPDATE orgs SET plan = ?, status = ?, stripe_subscription_id = ? WHERE stripe_customer_id = ?")
    .run(plan, sub.status, sub.id, customer);
}

export async function handleWebhook(rawBody: Buffer, signature: string) {
  const stripe = client();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, env("STRIPE_WEBHOOK_SECRET"));
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(400, "Bad webhook signature");
  }
  if (event.livemode) throw new HttpError(400, "Live events are not accepted");
  if (db.prepare("SELECT 1 FROM stripe_events WHERE id = ?").get(event.id)) return; // duplicate delivery

  // The success page proves nothing. Only these signed events change the plan.
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    if (typeof session.subscription === "string") await syncSubscription(stripe, session.subscription, Number(session.client_reference_id));
  } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    await syncSubscription(stripe, event.data.object.id);
  }
  // Recorded only after success: if something threw, Stripe retries and we process it again.
  db.prepare("INSERT OR IGNORE INTO stripe_events (id, type) VALUES (?, ?)").run(event.id, event.type);
}
