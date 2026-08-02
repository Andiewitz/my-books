import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ensureSchema } from "../../lib/db";
import { getSessionToken, getUserByToken } from "../../lib/auth";

export const config = { runtime: "nodejs" };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }
  await ensureSchema();
  const token = getSessionToken(req);
  const user = token ? await getUserByToken(token) : null;
  res.status(200).json({ user });
}
