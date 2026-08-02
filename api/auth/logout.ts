import type { VercelRequest, VercelResponse } from "@vercel/node";
import { destroySession, getSessionToken, clearCookie } from "../../lib/auth";
import { env } from "../../lib/env";
import { methodGuard } from "../../lib/http";

export const config = { runtime: "nodejs" };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!methodGuard(req, res, "POST")) return;

  const token = getSessionToken(req);
  if (token) {
    await destroySession(token);
  }
  clearCookie(res, env.COOKIE_NAME);
  res.status(200).json({ ok: true });
}
