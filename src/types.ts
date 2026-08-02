export interface Book {
  id: string; // "book-1", "book-2", etc.
  title: string;
  image: string;
  synopsis: string;
  author?: string;
  createdAt?: string;
}

export interface Chapter {
  id: string; // "chapter-1", "chapter-2"
  bookId: string;
  title: string;
  content: string; // The pasted text from Google Docs
  order: number; // 1, 2, 3...
  createdAt: string;
}

export interface BookStats {
  likesCount: number;
  likedBy: string[];
}
