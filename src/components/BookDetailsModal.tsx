"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, 
  Heart, 
  BookOpen, 
  Star, 
  Sparkles, 
  ChevronRight, 
  Calendar,
  Layers,
  Edit2
} from "lucide-react";
import { db, doc, getDocs, collection } from "../lib/firebase";
import { Book, Chapter, BookStats } from "../types";

interface BookDetailsModalProps {
  book: Book;
  user: any;
  bookStats: BookStats | null;
  onClose: () => void;
  onLike: (bookId: number) => void;
  onReadChapter: (chapter: Chapter) => void;
  onOpenCreatorStudio: (book: Book) => void;
}

export function BookDetailsModal({ 
  book, 
  user, 
  bookStats, 
  onClose, 
  onLike, 
  onReadChapter,
  onOpenCreatorStudio 
}: BookDetailsModalProps) {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastReadChapterId, setLastReadChapterId] = useState<string | null>(null);

  useEffect(() => {
    fetchChapters();
    // Retrieve last read chapter for this book from localStorage
    const lastRead = localStorage.getItem(`lastRead-book-${book.id}`);
    if (lastRead) {
      setLastReadChapterId(lastRead);
    }
  }, [book]);

  const fetchChapters = async () => {
    setIsLoading(true);
    try {
      const colRef = collection(db, "books", book.id, "chapters");
      const snap = await getDocs(colRef);
      const list: Chapter[] = [];
      snap.forEach((doc) => {
        const d = doc.data();
        list.push({
          id: doc.id,
          bookId: book.id,
          title: d.title || "",
          content: d.content || "",
          order: d.order || 0,
          createdAt: d.createdAt || ""
        });
      });
      list.sort((a, b) => a.order - b.order);
      setChapters(list);
    } catch (err) {
      console.error("Error fetching chapters for modal:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const likesCount = bookStats?.likesCount || 0;
  const isLiked = user && bookStats?.likedBy.includes(user.uid);
  const isAuthor = user?.email === "gracefulandrei@gmail.com";

  // Find the last read chapter object or default to first chapter
  const resumeChapter = chapters.find(c => c.id === lastReadChapterId) || chapters[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: "spring", stiffness: 350, damping: 25 }}
        className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl relative text-[#1a1a1a] overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[90vh] md:max-h-[85vh]"
      >
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute right-4 top-4 z-20 bg-black/10 hover:bg-black/20 text-white md:text-gray-800 p-2 rounded-full backdrop-blur-sm transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side: Artwork Column */}
        <div className="md:col-span-4 relative bg-[#1a1a1a] text-white flex flex-col justify-end p-6 min-h-[300px] md:min-h-full">
          <div className="absolute inset-0 z-0">
            <img 
              src={book.image} 
              alt={book.title} 
              className="w-full h-full object-cover opacity-40 blur-sm scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121212] via-[#121212]/40 to-black/30" />
          </div>

          <div className="relative z-10 flex flex-col items-center justify-center h-full pt-4 md:pt-0">
            <motion.div 
              whileHover={{ scale: 1.05, rotateY: -10 }}
              className="w-40 h-60 rounded-none shadow-2xl overflow-hidden border border-white/15 cursor-pointer perspective-1000"
            >
              <img src={book.image} alt={book.title} className="w-full h-full object-cover" />
            </motion.div>

            {/* Support and Likes stats */}
            <div className="mt-6 flex flex-col items-center gap-2">
              <button 
                onClick={() => onLike(parseInt(book.id.replace("book-", "")) || 0)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer shadow-md active:scale-95 ${
                  isLiked 
                    ? "bg-brand-orange text-white" 
                    : "bg-white text-gray-900 hover:bg-gray-100"
                }`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
                <span>{isLiked ? "Liked & Supported" : "Add Support Core"}</span>
              </button>
              <p className="text-[11px] text-gray-400 font-bold uppercase tracking-wider">
                Supported by {likesCount} Readers
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Information Column */}
        <div className="md:col-span-8 flex flex-col h-full bg-[#faf8f5]">
          <div className="p-6 md:p-8 overflow-y-auto flex-1 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-brand-orange text-xs font-bold uppercase tracking-widest mb-1.5">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>Early Manuscript Access</span>
              </div>
              <h2 className="font-display font-black text-3xl md:text-4xl text-gray-900 tracking-tight leading-none mb-2">
                {book.title}
              </h2>
              <p className="text-sm text-gray-500 font-sans font-medium">
                By <strong className="text-gray-800 font-bold">{book.author || "Early Draft Team"}</strong>
              </p>
            </div>

            {/* Synopsis */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Synopsis</h4>
              <p className="font-sans text-sm md:text-base text-gray-700 leading-relaxed max-w-xl">
                {book.synopsis || "Welcome to my private manuscript desk. This early-access book is hosted on Firestore so you will automatically see my chapters, revisions, and side stories the instant I finish drafting them. Click support below to save it to your profile!"}
              </p>
            </div>

            {/* Action panel for reading */}
            {chapters.length > 0 && (
              <div className="bg-white border border-gray-200/60 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-brand-cream/30 rounded-full text-brand-orange">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-sm text-gray-800">
                      {lastReadChapterId ? "Resume Reading Voyage" : "Embark on Reading Voyage"}
                    </h5>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {resumeChapter ? `Continue at: ${resumeChapter.title}` : "Ready to read drafts!"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onReadChapter(resumeChapter)}
                  className="bg-brand-orange hover:bg-brand-orange/95 text-white font-bold text-sm px-6 py-2.5 rounded-full flex items-center gap-1.5 transition-all duration-200 hover:scale-105 shadow-md active:scale-95 cursor-pointer"
                >
                  <span>{lastReadChapterId ? "Resume Now" : "Read Chapter 1"}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Chapters list */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Draft Chapters ({chapters.length})</h4>
                {isAuthor && (
                  <button 
                    onClick={() => onOpenCreatorStudio(book)}
                    className="text-xs font-bold text-brand-orange hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" /> Edit in Studio
                  </button>
                )}
              </div>

              {isLoading ? (
                <div className="text-center py-6 text-sm text-gray-400">Retrieving manuscripts...</div>
              ) : chapters.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-200 rounded-2xl p-6 text-center text-xs text-gray-400 font-sans">
                  No draft chapters published to this book file yet. 
                  {isAuthor && " Tap 'Edit in Studio' to paste from Google Docs!"}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1">
                  {chapters.map((chap) => {
                    const isLastRead = chap.id === lastReadChapterId;
                    return (
                      <button
                        key={chap.id}
                        onClick={() => onReadChapter(chap)}
                        className={`text-left p-3 rounded-xl border transition-all hover:scale-[1.01] cursor-pointer flex justify-between items-center ${
                          isLastRead 
                            ? "bg-brand-cream/20 border-brand-orange text-brand-orange font-bold" 
                            : "bg-white hover:bg-gray-50 border-gray-100"
                        }`}
                      >
                        <div className="truncate pr-2">
                          <span className="font-mono text-[10px] block text-gray-400 font-bold tracking-wider">
                            CHAPTER {chap.order}
                          </span>
                          <span className="text-sm font-bold truncate block">
                            {chap.title}
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Bottom stats footer */}
          <div className="border-t border-gray-200/80 px-8 py-3 bg-white flex justify-between items-center text-[10px] text-gray-400 font-bold uppercase tracking-wider">
            <div className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Synced instantly with Google Writer Desk</span>
            </div>
            <div className="flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" />
              <span>Realtime Draft Database</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
