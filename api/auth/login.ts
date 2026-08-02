import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ensureSchema, getUserByEmail } from "../../lib/db";
import {
  createSession,
  mapUser,
  setCookie,
  verifyPassword,
} from "../../lib/auth";
import { env } from "../../lib/env";
import { methodGuard } from "../../lib/http";

export const config = { runtime: "nodejs" };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!methodGuard(req, res, "POST")) return;

  const { email, password } = req.body || {};
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  await ensureSchema();
  const user = await getUserByEmail(String(email));
  if (!user || !user.password_hash) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const valid = await verifyPassword(String(password), user.password_hash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const token = await createSession(user.id);
  setCookie(res, env.COOKIE_NAME, token, env.SESSION_MAX_AGE_SECONDS);
  res.status(200).json({ user: mapUser(user) });
}
