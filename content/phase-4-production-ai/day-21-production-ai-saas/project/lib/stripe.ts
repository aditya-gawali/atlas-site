// Payments in TEST MODE only. Card details are entered on Stripe's page and never reach this app.
import Stripe from "stripe";

export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key?.startsWith("sk_test_")) throw new Error("Set STRIPE_SECRET_KEY to a test-mode key (sk_test_...)");
  return new Stripe(key);
}
