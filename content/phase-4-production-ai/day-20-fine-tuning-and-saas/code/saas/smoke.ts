// End-to-end checks: auth, roles, tenant isolation, usage limit and rate limit. No API keys needed.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

// Set before the app loads (dotenv does not override these).
Object.assign(process.env, { DB_PATH: ":memory:", FREE_QUESTIONS: "3", GEMINI_API_KEY: "your_disabled_for_tests", STRIPE_SECRET_KEY: "sk_test_replace_me" });
const { app } = await import("./server.js");
await new Promise<void>((done) => app.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${(app.address() as { port: number }).port}`;

async function call(method: string, path: string, body?: object, cookie = "") {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", cookie },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: (await res.json()) as any, cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "" };
}

const password = randomBytes(12).toString("hex"); // throwaway test value
async function signUp(email: string, orgName: string) {
  assert.equal((await call("POST", "/register", { email, password, orgName })).status, 201);
  return (await call("POST", "/login", { email, password })).cookie;
}

const acme = await signUp("owner@acme.test", "Acme");
const globex = await signUp("owner@globex.test", "Globex");
await signUp("staff@acme.test", "Staff personal space");

const created = await call("POST", "/documents", { title: "Travel", text: "Hotel limit is 120 USD per night." }, acme);
assert.equal(created.status, 201);

// Tenant isolation
assert.deepEqual((await call("GET", "/documents", undefined, globex)).data, []);
assert.equal((await call("DELETE", `/documents/${created.data.id}`, undefined, globex)).status, 404);
assert.equal((await call("POST", "/ask", { question: "What is the hotel limit?" }, globex)).data.sources.length, 0);
assert.equal((await call("GET", "/documents")).status, 401);
console.log("✓ isolation and login");

// Roles: log in to Acme as a plain member
assert.equal((await call("POST", "/members", { email: "staff@acme.test", role: "member" }, acme)).status, 201);
const acmeId = 1; // first organisation created in this fresh database
const member = (await call("POST", "/login", { email: "staff@acme.test", password, orgId: acmeId })).cookie;
assert.equal((await call("GET", "/documents", undefined, member)).data.length, 1);
assert.equal((await call("POST", "/documents", { title: "x", text: "y" }, member)).status, 403);
assert.equal((await call("POST", "/billing/checkout", { plan: "pro" }, member)).status, 403);
assert.equal((await call("POST", "/billing/checkout", { plan: "pro" }, acme)).status, 503); // Stripe not configured
console.log("✓ roles");

// Usage limit (3 questions in this test)
for (let i = 0; i < 3; i++) assert.equal((await call("POST", "/ask", { question: "hotel limit?" }, acme)).status, 200);
assert.equal((await call("POST", "/ask", { question: "hotel limit?" }, acme)).status, 402);
console.log("✓ usage limit", (await call("GET", "/usage", undefined, acme)).data);

// Rate limit: keep calling until the bucket is empty
let status = 200;
for (let i = 0; i < 30 && status !== 429; i++) status = (await call("GET", "/documents", undefined, globex)).status;
assert.equal(status, 429);
console.log("✓ rate limit\nAll checks passed.");
app.close();
