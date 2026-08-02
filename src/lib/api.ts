import type { Book, Chapter, BookStats } from "../types";

export interface AppUser {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  createdAt: string;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data as T;
}

interface ChapterPayload {
  id?: string;
  title: string;
  content: string;
  order: number;
  createdAt?: string;
}

export const api = {
  me: () => request<{ user: AppUser | null }>("/auth/me"),
  login: (email: string, password: string) =>
    request<{ user: AppUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  signup: (name: string, email: string, password: string) =>
    request<{ user: AppUser }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
  logout: () => request<{ ok: boolean }>("/auth/logout", { method: "POST" }),

  getBooks: () =>
    request<{ books: Book[]; stats: Record<string, BookStats> }>("/books"),
  createBook: (data: {
    title: string;
    image: string;
    synopsis: string;
    author: string;
    createdAt: string;
  }) =>
    request<{ book: Book }>("/books", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getChapters: (bookId: string) =>
    request<{ chapters: Chapter[] }>(
      `/books/${encodeURIComponent(bookId)}/chapters`
    ),
  saveChapter: (bookId: string, payload: ChapterPayload) =>
    request<{ chapter: Chapter }>(
      `/books/${encodeURIComponent(bookId)}/chapters`,
      { method: "POST", body: JSON.stringify(payload) }
    ),
  deleteChapter: (bookId: string, chapterId: string) =>
    request<{ ok: boolean }>(
      `/books/${encodeURIComponent(bookId)}/chapters/${encodeURIComponent(chapterId)}`,
      { method: "DELETE" }
    ),

  toggleLike: (bookId: string) =>
    request<{ stats: BookStats }>(
      `/books/${encodeURIComponent(bookId)}/like`,
      { method: "POST" }
    ),
};
