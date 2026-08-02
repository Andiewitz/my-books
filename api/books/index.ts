import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  createBook,
  ensureSchema,
  getBooks,
  getStatsForAllBooks,
} from "../../lib/db";
import { requireUser } from "../../lib/auth";
import { methodGuard } from "../../lib/http";

export const config = { runtime: "nodejs" };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  await ensureSchema();

  if (req.method === "GET") {
    const [books, stats] = await Promise.all([getBooks(), getStatsForAllBooks()]);
    res.status(200).json({ books, stats });
    return;
  }

  if (req.method === "POST") {
    const user = await requireUser(req, res);
    if (!user) return;

    const { title, image, synopsis, author, createdAt } = req.body || {};
    if (!title) {
      res.status(400).json({ error: "A book title is required." });
      return;
    }

    const id = `book-${Date.now()}`;
    const book = await createBook({
      id,
      title: String(title),
      image: image ? String(image) : "",
      synopsis: synopsis ? String(synopsis) : "",
      author: author ? String(author) : user.displayName || "Author",
      createdAt: createdAt || new Date().toISOString(),
    });
    res.status(201).json({ book });
    return;
  }

  res.status(405).json({ error: "Method not allowed." });
}
