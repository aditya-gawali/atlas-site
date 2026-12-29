// Email + password auth: scrypt hashes, random session tokens (only their hash is stored).
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { db } from "./db";

export interface Ctx { userId: number; orgId: number; role: "owner" | "member"; plan: "free" | "pro"; email: string }

const WEEK = 7 * 24 * 3600 * 1000;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

const DUMMY = hashPassword("not-a-real-password"); // same work when the email is unknown

export function verifyLogin(email: string, password: string): number | null {
  const user = db.prepare("SELECT id, password_hash FROM users WHERE email = ?").get(email) as { id: number; password_hash: string } | undefined;
  const stored = user?.password_hash ?? DUMMY;
  const ok = timingSafeEqual(Buffer.from(stored), Buffer.from(hashPassword(password, stored.split(":")[0])));
  return ok && user ? user.id : null;
}

// Registering creates a new workspace with this user as its owner.
export function register(email: string, password: string, workspace: string): number {
  return db.transaction(() => {
    const orgId = db.prepare("INSERT INTO orgs (name) VALUES (?)").run(workspace).lastInsertRowid;
    return addUser(Number(orgId), email, password, "owner");
  })();
}

export const addUser = (orgId: number, email: string, password: string, role: Ctx["role"]) =>
  Number(db.prepare("INSERT INTO users (org_id, email, password_hash, role) VALUES (?, ?, ?, ?)")
    .run(orgId, email, hashPassword(password), role).lastInsertRowid);

export function sessionCookie(userId: number | null) {
  const secure = process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
  const flags = `Path=/; HttpOnly; SameSite=Lax${secure}`;
  if (userId === null) return `session=; Max-Age=0; ${flags}`;
  const token = randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(sha(token), userId, Date.now() + WEEK);
  return `session=${token}; Max-Age=${WEEK / 1000}; ${flags}`;
}

const tokenOf = (req: Request) => req.headers.get("cookie")?.match(/(?:^|; )session=([a-f0-9]{64})/)?.[1];

export function getContext(req: Request): Ctx | null {
  const token = tokenOf(req);
  if (!token) return null;
  return (db.prepare(`SELECT u.id AS userId, u.org_id AS orgId, u.role, u.email, o.plan FROM sessions s
    JOIN users u ON u.id = s.user_id JOIN orgs o ON o.id = u.org_id WHERE s.token_hash = ? AND s.expires_at > ?`)
    .get(sha(token), Date.now()) as Ctx | undefined) ?? null;
}

export function endSession(req: Request) {
  const token = tokenOf(req);
  if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha(token));
}
