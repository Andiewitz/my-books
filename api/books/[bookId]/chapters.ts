import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  bookExists,
  ensureSchema,
  getChaptersForBook,
  upsertChapter,
} from "../../../lib/db";
import { requireUser } from "../../../lib/auth";
import { methodGuard, param } from "../../../lib/http";

export const config = { runtime: "nodejs" };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const bookId = param(req, "bookId");
  if (!bookId) {
    res.status(400).json({ error: "Missing book id." });
    return;
  }

  await ensureSchema();
  if (!(await bookExists(bookId))) {
    res.status(404).json({ error: "Book not found." });
    return;
  }

  if (req.method === "GET") {
    const chapters = await getChaptersForBook(bookId);
    res.status(200).json({ chapters });
    return;
  }

  if (req.method === "POST") {
    const user = await requireUser(req, res);
    if (!user) return;

    const { id, title, content, order, createdAt } = req.body || {};
    if (!title || !content) {
      res.status(400).json({ error: "Chapter title and content are required." });
      return;
    }

    const chapter = await upsertChapter(bookId, {
      id: id ? String(id) : undefined,
      title: String(title),
      content: String(content),
      order: typeof order === "number" ? order : 1,
      createdAt: createdAt ? String(createdAt) : undefined,
    });
    res.status(200).json({ chapter });
    return;
  }

  res.status(405).json({ error: "Method not allowed." });
}
