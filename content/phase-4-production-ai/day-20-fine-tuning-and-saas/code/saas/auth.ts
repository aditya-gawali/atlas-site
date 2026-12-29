// Passwords, sessions and roles. In a real product prefer a maintained auth library or provider.
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "./db.js";

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;
const WEEK = 7 * 24 * 60 * 60 * 1000;

export type Role = "owner" | "admin" | "member";
export interface Session { userId: number; orgId: number; role: Role }

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// Slow, salted hash. Never store or log the password itself.
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt, 64)).toString("hex")}`;
}

async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const actual = await derive(password, Buffer.from(salt, "hex"), 64);
  return timingSafeEqual(actual, Buffer.from(hash, "hex"));
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export async function register(email: string, password: string, orgName: string) {
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 12 || !orgName.trim()) throw new HttpError(400, "Valid email, 12+ character password and organisation name required");
  const hash = await hashPassword(password);
  db.transaction(() => {
    if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) throw new HttpError(409, "Email already registered");
    const userId = db.prepare("INSERT INTO users (email, password) VALUES (?, ?)").run(email, hash).lastInsertRowid;
    const orgId = db.prepare("INSERT INTO orgs (name) VALUES (?)").run(orgName.trim()).lastInsertRowid;
    db.prepare("INSERT INTO memberships (user_id, org_id, role) VALUES (?, ?, 'owner')").run(userId, orgId);
  })();
}

const dummyHash = await hashPassword(randomBytes(16).toString("hex"));

export async function login(email: string, password: string, orgId?: number) {
  const user = db.prepare("SELECT id, password FROM users WHERE email = ?").get(email) as { id: number; password: string } | undefined;
  // Hash even for unknown emails, so response time does not reveal who has an account.
  const valid = await verifyPassword(password, user?.password ?? dummyHash);
  if (!user || !valid) throw new HttpError(401, "Wrong email or password");
  const member = db.prepare("SELECT org_id FROM memberships WHERE user_id = ? AND (? IS NULL OR org_id = ?) ORDER BY org_id")
    .get(user.id, orgId ?? null, orgId ?? null) as { org_id: number } | undefined;
  if (!member) throw new HttpError(403, "Not a member of that organisation");
  const token = randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO sessions (token_hash, user_id, org_id, expires_at) VALUES (?, ?, ?, ?)")
    .run(sha256(token), user.id, member.org_id, Date.now() + WEEK);
  return token;
}

// The role is read from the database on every request, so removing a member works at once.
export function getSession(token: string | undefined): Session {
  const row = token && db.prepare(`SELECT s.user_id AS userId, s.org_id AS orgId, m.role FROM sessions s
    JOIN memberships m ON m.user_id = s.user_id AND m.org_id = s.org_id
    WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha256(token), Date.now());
  if (!row) throw new HttpError(401, "Please log in");
  return row as Session;
}

export const logout = (token: string) => db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));

export function requireRole(session: Session, ...roles: Role[]) {
  if (!roles.includes(session.role)) throw new HttpError(403, `Requires role: ${roles.join(" or ")}`);
}

export function addMember(orgId: number, email: string, role: string) {
  if (role !== "admin" && role !== "member") throw new HttpError(400, "Role must be admin or member");
  const user = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as { id: number } | undefined;
  if (!user) throw new HttpError(404, "That person must register first");
  db.prepare("INSERT OR IGNORE INTO memberships (user_id, org_id, role) VALUES (?, ?, ?)").run(user.id, orgId, role);
}
