import type { VercelRequest, VercelResponse } from "@vercel/node";
import { deleteChapter, ensureSchema } from "../../../../lib/db";
import { requireUser } from "../../../../lib/auth";
import { methodGuard, param } from "../../../../lib/http";

export const config = { runtime: "nodejs" };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!methodGuard(req, res, "DELETE")) return;

  const bookId = param(req, "bookId");
  const chapterId = param(req, "chapterId");
  if (!bookId || !chapterId) {
    res.status(400).json({ error: "Missing book or chapter id." });
    return;
  }

  const user = await requireUser(req, res);
  if (!user) return;

  await ensureSchema();
  await deleteChapter(bookId, chapterId);
  res.status(200).json({ ok: true });
}
