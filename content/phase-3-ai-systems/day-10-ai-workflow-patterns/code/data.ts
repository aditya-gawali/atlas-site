// Day 10 - Fake backend. Every lookup takes the customerId from the SESSION, so one
// customer can never read or refund another customer's order, whatever the message says.
export interface Order { id: string; customerId: string; item: string; amount: number; status: "shipped" | "delivered"; deliveredDaysAgo?: number }

const ORDERS: Order[] = [
  { id: "A100", customerId: "c1", item: "Wireless headphones", amount: 4999, status: "delivered", deliveredDaysAgo: 5 },
  { id: "A101", customerId: "c1", item: "Laptop stand", amount: 1899, status: "shipped" },
  { id: "A102", customerId: "c1", item: "Monitor", amount: 14999, status: "delivered", deliveredDaysAgo: 45 },
  { id: "B200", customerId: "c2", item: "Phone", amount: 29999, status: "delivered", deliveredDaysAgo: 2 },
];
const CUSTOMERS: Record<string, { name: string; tier: string }> = { c1: { name: "Priya", tier: "gold" }, c2: { name: "Rahul", tier: "standard" } };

const delay = () => new Promise((r) => setTimeout(r, 500)); // pretend each call takes 500 ms

export async function getOrder(orderId: string, customerId: string): Promise<Order> {
  await delay();
  const order = ORDERS.find((o) => o.id === orderId.toUpperCase() && o.customerId === customerId);
  if (!order) throw new Error(`No order ${orderId} on this account`);
  return order;
}

export async function getShipment(orderId: string) {
  await delay();
  return orderId.toUpperCase() === "A101" ? { carrier: "BlueDart", eta: "2 days" } : { carrier: "Delhivery", eta: "delivered" };
}

export async function getCustomer(customerId: string) {
  await delay();
  const c = CUSTOMERS[customerId];
  if (!c) throw new Error("Unknown customer");
  return c;
}

// Idempotent: asking twice never pays twice (retries and double clicks are normal in real systems).
const refunded = new Map<string, string>();
export async function issueRefund(order: Order): Promise<string> {
  await delay();
  if (!refunded.has(order.id)) refunded.set(order.id, `RF-${order.id}-${order.amount}`);
  return refunded.get(order.id)!;
}
