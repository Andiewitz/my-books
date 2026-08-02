import type { VercelRequest, VercelResponse } from "@vercel/node";
import { bookExists, ensureSchema, toggleLike } from "../../../lib/db";
import { requireUser } from "../../../lib/auth";
import { methodGuard, param } from "../../../lib/http";

export const config = { runtime: "nodejs" };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!methodGuard(req, res, "POST")) return;

  const bookId = param(req, "bookId");
  if (!bookId) {
    res.status(400).json({ error: "Missing book id." });
    return;
  }

  const user = await requireUser(req, res);
  if (!user) return;

  await ensureSchema();
  if (!(await bookExists(bookId))) {
    res.status(404).json({ error: "Book not found." });
    return;
  }

  const stats = await toggleLike(bookId, user.uid);
  res.status(200).json({ stats });
}
