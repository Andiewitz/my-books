import crypto from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createUser, ensureSchema, getUserByEmail } from "../../lib/db";
import { createSession, hashPassword, mapUser, setCookie } from "../../lib/auth";
import { env } from "../../lib/env";
import { methodGuard } from "../../lib/http";

export const config = { runtime: "nodejs" };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!methodGuard(req, res, "POST")) return;

  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    res.status(400).json({ error: "Name, email, and password are required." });
    return;
  }
  if (!EMAIL_RE.test(String(email))) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }
  if (String(password).length < 6) {
    res.status(400).json({ error: "Password should be at least 6 characters." });
    return;
  }

  await ensureSchema();
  const existing = await getUserByEmail(String(email));
  if (existing) {
    res.status(409).json({ error: "This email address is already in use." });
    return;
  }

  const user = await createUser({
    id: crypto.randomUUID(),
    email: String(email).toLowerCase(),
    name: String(name),
    passwordHash: await hashPassword(String(password)),
  });

  const token = await createSession(user.id);
  setCookie(res, env.COOKIE_NAME, token, env.SESSION_MAX_AGE_SECONDS);
  res.status(201).json({ user: mapUser(user) });
}
