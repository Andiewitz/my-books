"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ArrowLeft, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  Type, 
  Coffee, 
  Moon, 
  Sun,
  Award,
  Maximize2,
  BookOpen
} from "lucide-react";
import { Chapter, Book } from "../types";
import { db, collection, getDocs } from "../lib/firebase";

interface ReadingRoomProps {
  chapter: Chapter;
  book: Book;
  onBackToBook: () => void;
}

type ThemeName = "parchment" | "sepia" | "midnight" | "light";
type FontStyle = "serif" | "sans";

const THEMES: Record<ThemeName, { bg: string; text: string; name: string; border: string }> = {
  parchment: {
    bg: "bg-[#fbf7f0]",
    text: "text-[#2e261e]",
    name: "Parchment",
    border: "border-[#e6dfd3]"
  },
  sepia: {
    bg: "bg-[#f4ebd0]",
    text: "text-[#433422]",
    name: "Sepia",
    border: "border-[#ded3b6]"
  },
  midnight: {
    bg: "bg-[#121212]",
    text: "text-[#d1d5db]",
    name: "Midnight",
    border: "border-[#262626]"
  },
  light: {
    bg: "bg-[#ffffff]",
    text: "text-[#1f2937]",
    name: "Classic",
    border: "border-[#f3f4f6]"
  }
};

export function ReadingRoom({ chapter, book, onBackToBook }: ReadingRoomProps) {
  const [currentChapter, setCurrentChapter] = useState<Chapter>(chapter);
  const [allChapters, setAllChapters] = useState<Chapter[]>([]);
  const [theme, setTheme] = useState<ThemeName>("parchment");
  const [fontStyle, setFontStyle] = useState<FontStyle>("serif");
  const [fontSize, setFontSize] = useState<number>(18); // px
  const [showSettings, setShowSettings] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);

  // Load all chapters to handle next/prev navigation
  useEffect(() => {
    fetchAllChapters();
  }, [book]);

  // Handle setting active chapter and storing in local storage
  useEffect(() => {
    if (currentChapter) {
      localStorage.setItem(`lastRead-book-${book.id}`, currentChapter.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentChapter, book]);

  // Progress Bar update
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const progress = (window.scrollY / totalHeight) * 100;
        setScrollProgress(progress);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const fetchAllChapters = async () => {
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
      setAllChapters(list);
    } catch (err) {
      console.error("Error loading chapters in ReadingRoom:", err);
    }
  };

  const activeIdx = allChapters.findIndex(c => c.id === currentChapter.id);
  const prevChapter = activeIdx > 0 ? allChapters[activeIdx - 1] : null;
  const nextChapter = activeIdx < allChapters.length - 1 ? allChapters[activeIdx + 1] : null;

  const handleNextChapter = () => {
    if (nextChapter) {
      setCurrentChapter(nextChapter);
    }
  };

  const handlePrevChapter = () => {
    if (prevChapter) {
      setCurrentChapter(prevChapter);
    }
  };

  // Convert plain text to beautiful paragraphs for display
  const renderPlainContent = (text: string) => {
    return text
      .split(/\n\s*\n/)
      .filter((p) => p.trim())
      .map((p, idx) => (
        <p 
          key={idx} 
          className="indent-8 text-justify mb-6"
          style={{ fontSize: `${fontSize}px`, lineHeight: "1.8" }}
        >
          {p.trim()}
        </p>
      ));
  };

  const currentTheme = THEMES[theme];

  return (
    <div className={`min-h-screen ${currentTheme.bg} ${currentTheme.text} transition-colors duration-300 flex flex-col font-sans pb-24`}>
      {/* Top Reading Controls Bar */}
      <div className={`fixed top-0 w-full z-40 bg-opacity-95 backdrop-blur-md border-b ${currentTheme.bg} ${currentTheme.border} px-4 py-3 flex items-center justify-between`}>
        <button 
          onClick={onBackToBook}
          className="flex items-center gap-1.5 font-bold text-sm cursor-pointer hover:opacity-85"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Exit Reading Room</span>
        </button>

        <div className="flex items-center gap-3">
          {/* Quick theme toggles */}
          <div className="flex gap-1.5 border rounded-full p-1 bg-black/5 dark:bg-white/5">
            <button 
              onClick={() => setTheme("parchment")} 
              className={`p-1.5 rounded-full cursor-pointer transition-all ${theme === "parchment" ? "bg-amber-100 text-amber-950 scale-105" : "opacity-60"}`}
              title="Parchment theme"
            >
              <Coffee className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setTheme("sepia")} 
              className={`p-1.5 rounded-full cursor-pointer transition-all ${theme === "sepia" ? "bg-orange-100 text-orange-950 scale-105" : "opacity-60"}`}
              title="Sepia theme"
            >
              <Sun className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setTheme("midnight")} 
              className={`p-1.5 rounded-full cursor-pointer transition-all ${theme === "midnight" ? "bg-neutral-800 text-white scale-105" : "opacity-60"}`}
              title="Midnight theme"
            >
              <Moon className="w-4 h-4" />
            </button>
          </div>

          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {/* Scroll Progress Bar */}
        <div className="absolute bottom-0 left-0 h-[2px] bg-brand-orange transition-all duration-75" style={{ width: `${scrollProgress}%` }} />
      </div>

      {/* Settings Panel Drawer */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-14 right-4 z-40 p-4 rounded-2xl border shadow-xl w-64 ${currentTheme.bg} ${currentTheme.border}`}
          >
            <div className="space-y-4 text-xs font-bold uppercase tracking-wider">
              {/* Font Family Selection */}
              <div className="space-y-1.5">
                <span className="text-gray-400 block">Typography pairing</span>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setFontStyle("serif")}
                    className={`py-1.5 rounded border font-serif text-sm transition-all cursor-pointer ${fontStyle === "serif" ? "border-brand-orange text-brand-orange bg-brand-orange/5" : "border-gray-200"}`}
                  >
                    Elegant Serif
                  </button>
                  <button 
                    onClick={() => setFontStyle("sans")}
                    className={`py-1.5 rounded border font-sans text-sm transition-all cursor-pointer ${fontStyle === "sans" ? "border-brand-orange text-brand-orange bg-brand-orange/5" : "border-gray-200"}`}
                  >
                    Modern Sans
                  </button>
                </div>
              </div>

              {/* Font Size Selector */}
              <div className="space-y-1.5">
                <span className="text-gray-400 block">Font Size: {fontSize}px</span>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setFontSize(Math.max(14, fontSize - 1))}
                    className="flex-1 py-1 rounded border text-center font-bold text-sm hover:bg-black/5 cursor-pointer"
                  >
                    A-
                  </button>
                  <button 
                    onClick={() => setFontSize(Math.min(26, fontSize + 1))}
                    className="flex-1 py-1 rounded border text-center font-bold text-sm hover:bg-black/5 cursor-pointer"
                  >
                    A+
                  </button>
                </div>
              </div>

              {/* Theme Selector */}
              <div className="space-y-1.5">
                <span className="text-gray-400 block">Parchment Backdrops</span>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(THEMES) as ThemeName[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTheme(t)}
                      className={`py-1.5 rounded border transition-all text-[11px] font-bold cursor-pointer ${
                        theme === t 
                          ? "border-brand-orange text-brand-orange bg-brand-orange/5" 
                          : "border-gray-200"
                      }`}
                    >
                      {THEMES[t].name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reader Sanctuary Body */}
      <main ref={containerRef} className="flex-1 pt-24 px-4 md:px-8 max-w-2xl mx-auto w-full select-text selection:bg-brand-orange/20 selection:text-brand-orange">
        <article className={`space-y-8 ${fontStyle === "serif" ? "font-serif" : "font-sans"}`}>
          {/* Chapter Metadata and Title */}
          <header className="text-center mb-16 border-b pb-8 border-dashed border-gray-400/25">
            <span className="text-sm text-brand-orange uppercase tracking-widest font-bold">
              Chapter {currentChapter.order}
            </span>
            <h1 className="font-display font-black text-3xl md:text-4xl lg:text-[42px] tracking-tight leading-tight mt-2 text-gray-900 dark:text-white">
              {currentChapter.title}
            </h1>
            <p className="text-xs text-gray-400 font-sans uppercase tracking-wider mt-4">
              Book: {book.title} • Synced Live
            </p>
          </header>

          {/* Book Content Rendering */}
          <div className="prose prose-stone dark:prose-invert max-w-none">
            {/* If content is rich (contains html tags), render it. Else convert plain text. */}
            {currentChapter.content.includes("<p>") || currentChapter.content.includes("<div>") ? (
              <div 
                className="text-justify font-serif"
                style={{ fontSize: `${fontSize}px`, lineHeight: "1.8" }}
                dangerouslySetInnerHTML={{ __html: currentChapter.content }}
              />
            ) : (
              <div className="text-justify">
                {renderPlainContent(currentChapter.content)}
              </div>
            )}
          </div>
        </article>

        {/* Next & Previous navigation footers */}
        <footer className="mt-20 border-t border-dashed border-gray-400/25 pt-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 font-sans">
            {prevChapter ? (
              <button 
                onClick={handlePrevChapter}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-gray-200 hover:bg-black/5 dark:hover:bg-white/5 transition-all text-sm font-bold cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <div className="text-left">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase tracking-wider">Previous Chapter</span>
                  <span className="text-xs">{prevChapter.title}</span>
                </div>
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}

            {nextChapter ? (
              <button 
                onClick={handleNextChapter}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-brand-orange hover:bg-brand-orange/95 text-white transition-all text-sm font-bold cursor-pointer shadow-md"
              >
                <div className="text-right">
                  <span className="text-[10px] text-brand-orange-light block font-bold uppercase tracking-wider">Next Chapter</span>
                  <span className="text-xs">{nextChapter.title}</span>
                </div>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              /* If no more chapters, they finished the draft! */
              <div className="bg-brand-cream/10 border border-brand-orange/20 rounded-2xl p-5 text-center flex flex-col items-center gap-2 max-w-md w-full">
                <Award className="w-8 h-8 text-brand-orange animate-bounce" />
                <h5 className="font-display font-extrabold text-sm text-brand-orange">End of Early Access Drafts!</h5>
                <p className="text-xs text-gray-400">
                  You have read all draft chapters currently available for **{book.title}**. Support the author to be notified as soon as new drafts are synced!
                </p>
              </div>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}
