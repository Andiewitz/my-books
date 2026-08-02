import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { db, ensureSchema, getUserById } from "./db";
import { env } from "./env";

export interface AppUser {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  createdAt: string;
}

export function mapUser(dbUser: {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  created_at: string;
}): AppUser {
  return {
    uid: dbUser.id,
    email: dbUser.email,
    displayName: dbUser.name,
    photoURL: dbUser.avatar,
    createdAt: dbUser.created_at,
  };
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (name) cookies[name] = decodeURIComponent(value);
  }
  return cookies;
}

export function getSessionToken(req: { headers: Record<string, unknown> }): string | null {
  const cookieHeader = typeof req.headers.cookie === "string" ? req.headers.cookie : undefined;
  const cookies = parseCookies(cookieHeader);
  return cookies[env.COOKIE_NAME] || null;
}

export function setCookie(
  res: { setHeader: (name: string, value: string) => void },
  name: string,
  value: string,
  maxAgeSeconds: number
): void {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "HttpOnly",
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
    "SameSite=Lax",
  ];
  if (env.IS_PROD) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function clearCookie(
  res: { setHeader: (name: string, value: string) => void },
  name: string
): void {
  const parts = [`${name}=`, "HttpOnly", "Path=/", "Max-Age=0", "SameSite=Lax"];
  if (env.IS_PROD) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

export async function createSession(userId: string): Promise<string> {
  await ensureSchema();
  const token = crypto.randomBytes(32).toString("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.SESSION_MAX_AGE_SECONDS * 1000).toISOString();
  await db.execute({
    sql: "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    args: [token, userId, now.toISOString(), expiresAt],
  });
  return token;
}

export async function destroySession(token: string): Promise<void> {
  await db.execute({ sql: "DELETE FROM sessions WHERE token = ?", args: [token] });
}

export async function getUserByToken(token: string): Promise<AppUser | null> {
  const { rows } = await db.execute({
    sql: "SELECT * FROM sessions WHERE token = ? AND expires_at > ?",
    args: [token, new Date().toISOString()],
  });
  if (rows.length === 0) return null;
  const user = await getUserById(String(rows[0].user_id));
  return user ? mapUser(user) : null;
}

export async function requireUser(
  req: { headers: Record<string, unknown> },
  res: {
    status: (code: number) => { json: (body: unknown) => void };
  }
): Promise<AppUser | null> {
  const token = getSessionToken(req);
  if (!token) {
    res.status(401).json({ error: "Not authenticated." });
    return null;
  }
  const user = await getUserByToken(token);
  if (!user) {
    res.status(401).json({ error: "Session expired. Please log in again." });
    return null;
  }
  return user;
}
