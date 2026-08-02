import { createClient } from "@libsql/client";
import { env } from "./env";
import { DEFAULT_SEED_BOOKS } from "./seed-books";
import type { Book, Chapter } from "../src/types";

export const db = createClient({
  url: env.TURSO_DATABASE_URL,
  authToken: env.TURSO_AUTH_TOKEN,
});

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    avatar TEXT,
    password_hash TEXT,
    google_id TEXT UNIQUE,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS books (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    image TEXT,
    synopsis TEXT,
    author TEXT,
    created_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS chapters (
    id TEXT PRIMARY KEY,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT,
    order_num INTEGER NOT NULL,
    created_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_chapters_book ON chapters(book_id)`,
  `CREATE TABLE IF NOT EXISTS book_likes (
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT,
    PRIMARY KEY (book_id, user_id)
  )`,
];

let schemaReady: Promise<void> | null = null;

async function applySchema(): Promise<void> {
  for (const statement of SCHEMA_STATEMENTS) {
    await db.execute(statement);
  }
  await seedIfEmpty();
}

export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = applySchema().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

export async function seedIfEmpty(): Promise<void> {
  const { rows } = await db.execute("SELECT COUNT(*) AS c FROM books");
  const count = Number(rows[0]?.c || 0);
  if (count > 0) return;

  for (const book of DEFAULT_SEED_BOOKS) {
    await db.execute({
      sql: "INSERT INTO books (id, title, image, synopsis, author, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      args: [book.id, book.title, book.image, book.synopsis, book.author, ""],
    });
  }
}

// ---------- Users ----------

export interface DbUser {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  password_hash: string | null;
  google_id: string | null;
  created_at: string;
}

function mapUserRow(row: Record<string, unknown>): DbUser {
  return {
    id: String(row.id),
    email: String(row.email),
    name: row.name ? String(row.name) : null,
    avatar: row.avatar ? String(row.avatar) : null,
    password_hash: row.password_hash ? String(row.password_hash) : null,
    google_id: row.google_id ? String(row.google_id) : null,
    created_at: String(row.created_at),
  };
}

export async function getUserById(id: string): Promise<DbUser | null> {
  const { rows } = await db.execute({
    sql: "SELECT * FROM users WHERE id = ?",
    args: [id],
  });
  return rows.length ? mapUserRow(rows[0]) : null;
}

export async function getUserByEmail(email: string): Promise<DbUser | null> {
  const { rows } = await db.execute({
    sql: "SELECT * FROM users WHERE lower(email) = lower(?)",
    args: [email],
  });
  return rows.length ? mapUserRow(rows[0]) : null;
}

export async function getUserByGoogleId(googleId: string): Promise<DbUser | null> {
  const { rows } = await db.execute({
    sql: "SELECT * FROM users WHERE google_id = ?",
    args: [googleId],
  });
  return rows.length ? mapUserRow(rows[0]) : null;
}

export async function createUser(input: {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  passwordHash?: string;
  googleId?: string;
}): Promise<DbUser> {
  const createdAt = new Date().toISOString();
  await db.execute({
    sql: "INSERT INTO users (id, email, name, avatar, password_hash, google_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    args: [
      input.id,
      input.email,
      input.name ?? null,
      input.avatar ?? null,
      input.passwordHash ?? null,
      input.googleId ?? null,
      createdAt,
    ],
  });
  return (await getUserById(input.id))!;
}

// ---------- Books ----------

function mapBookRow(row: Record<string, unknown>): Book {
  return {
    id: String(row.id),
    title: String(row.title),
    image: row.image ? String(row.image) : "",
    synopsis: row.synopsis ? String(row.synopsis) : "",
    author: row.author ? String(row.author) : "Andrei",
    createdAt: row.created_at ? String(row.created_at) : "",
  };
}

export async function getBooks(): Promise<Book[]> {
  const { rows } = await db.execute("SELECT * FROM books ORDER BY id");
  return rows.map(mapBookRow);
}

export async function bookExists(id: string): Promise<boolean> {
  const { rows } = await db.execute({
    sql: "SELECT 1 FROM books WHERE id = ?",
    args: [id],
  });
  return rows.length > 0;
}

export async function createBook(input: {
  id: string;
  title: string;
  image: string;
  synopsis: string;
  author: string;
  createdAt: string;
}): Promise<Book> {
  await db.execute({
    sql: "INSERT INTO books (id, title, image, synopsis, author, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    args: [input.id, input.title, input.image, input.synopsis, input.author, input.createdAt],
  });
  return (await getBooks()).find((b) => b.id === input.id)!;
}

// ---------- Chapters ----------

function mapChapterRow(row: Record<string, unknown>): Chapter {
  return {
    id: String(row.id),
    bookId: String(row.book_id),
    title: String(row.title),
    content: row.content ? String(row.content) : "",
    order: Number(row.order_num),
    createdAt: String(row.created_at),
  };
}

export async function getChaptersForBook(bookId: string): Promise<Chapter[]> {
  const { rows } = await db.execute({
    sql: "SELECT * FROM chapters WHERE book_id = ? ORDER BY order_num",
    args: [bookId],
  });
  return rows.map(mapChapterRow);
}

export async function upsertChapter(
  bookId: string,
  chapter: { id?: string; title: string; content: string; order: number; createdAt?: string }
): Promise<Chapter> {
  const id = chapter.id || `chapter-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const createdAt = chapter.createdAt || new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO chapters (id, book_id, title, content, order_num, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            title = excluded.title,
            content = excluded.content,
            order_num = excluded.order_num`,
    args: [id, bookId, chapter.title, chapter.content, chapter.order, createdAt],
  });
  const { rows } = await db.execute({
    sql: "SELECT * FROM chapters WHERE id = ?",
    args: [id],
  });
  return mapChapterRow(rows[0]);
}

export async function deleteChapter(bookId: string, chapterId: string): Promise<void> {
  await db.execute({
    sql: "DELETE FROM chapters WHERE id = ? AND book_id = ?",
    args: [chapterId, bookId],
  });
}

// ---------- Likes ----------

export interface BookStats {
  likesCount: number;
  likedBy: string[];
}

export async function getStatsForBook(bookId: string): Promise<BookStats> {
  const { rows } = await db.execute({
    sql: "SELECT user_id FROM book_likes WHERE book_id = ?",
    args: [bookId],
  });
  return {
    likesCount: rows.length,
    likedBy: rows.map((r) => String(r.user_id)),
  };
}

export async function getStatsForAllBooks(): Promise<Record<string, BookStats>> {
  const { rows } = await db.execute("SELECT book_id, user_id FROM book_likes");
  const stats: Record<string, BookStats> = {};
  for (const row of rows) {
    const bookId = String(row.book_id);
    if (!stats[bookId]) {
      stats[bookId] = { likesCount: 0, likedBy: [] };
    }
    stats[bookId].likesCount += 1;
    stats[bookId].likedBy.push(String(row.user_id));
  }
  return stats;
}

export async function toggleLike(bookId: string, userId: string): Promise<BookStats> {
  const { rows } = await db.execute({
    sql: "SELECT 1 FROM book_likes WHERE book_id = ? AND user_id = ?",
    args: [bookId, userId],
  });

  if (rows.length > 0) {
    await db.execute({
      sql: "DELETE FROM book_likes WHERE book_id = ? AND user_id = ?",
      args: [bookId, userId],
    });
  } else {
    await db.execute({
      sql: "INSERT INTO book_likes (book_id, user_id, created_at) VALUES (?, ?, ?)",
      args: [bookId, userId, new Date().toISOString()],
    });
  }

  return getStatsForBook(bookId);
}
