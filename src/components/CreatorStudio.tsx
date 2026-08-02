"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, 
  Trash2, 
  FileText, 
  Sparkles, 
  Check, 
  BookOpen, 
  Image as ImageIcon, 
  ChevronRight, 
  ArrowLeft,
  X,
  HelpCircle,
  Eye,
  Edit2
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { db, doc, setDoc, collection, updateDoc, getDocs, deleteDoc } from "../lib/firebase";
import { Book, Chapter } from "../types";

interface CreatorStudioProps {
  user: any;
  books: Book[];
  onClose: () => void;
  onRefreshBooks: () => void;
}

const COVER_PRESETS = [
  "https://images.unsplash.com/photo-1529335764857-3f1164d1cb24?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1510525009512-ad7fc13eefab?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80"
];

export function CreatorStudio({ user, books, onClose, onRefreshBooks }: CreatorStudioProps) {
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [activeTab, setActiveTab] = useState<"books" | "chapters" | "compose">("books");
  
  // Book creation state
  const [isCreatingBook, setIsCreatingBook] = useState(false);
  const [bookTitle, setBookTitle] = useState("");
  const [bookSynopsis, setBookSynopsis] = useState("");
  const [bookCover, setBookCover] = useState(COVER_PRESETS[0]);
  const [customCover, setCustomCover] = useState("");

  // Chapter state
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [chapterTitle, setChapterTitle] = useState("");
  const [chapterNumber, setChapterNumber] = useState<number>(1);
  const [pasteMode, setPasteMode] = useState<"rich" | "plain">("rich");
  const [plainContent, setPlainContent] = useState("");
  const [richContent, setRichContent] = useState("");
  const [isPreviewing, setIsPreviewing] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const richEditorRef = useRef<HTMLDivElement>(null);

  // Sync chapters when book selection changes
  useEffect(() => {
    if (selectedBook) {
      fetchChapters(selectedBook.id);
      setActiveTab("chapters");
    } else {
      setChapters([]);
    }
  }, [selectedBook]);

  // Handle rich content updates when editor changes
  const handleEditorInput = () => {
    if (richEditorRef.current) {
      setRichContent(richEditorRef.current.innerHTML);
    }
  };

  // Sync rich content to editor when entering edit mode
  useEffect(() => {
    if (richEditorRef.current && activeTab === "compose") {
      richEditorRef.current.innerHTML = richContent;
    }
  }, [richContent, activeTab]);

  const fetchChapters = async (bookId: string) => {
    setIsLoading(true);
    try {
      const colRef = collection(db, "books", bookId, "chapters");
      const snap = await getDocs(colRef);
      const list: Chapter[] = [];
      snap.forEach((doc) => {
        const d = doc.data();
        list.push({
          id: doc.id,
          bookId,
          title: d.title || "",
          content: d.content || "",
          order: d.order || 0,
          createdAt: d.createdAt || ""
        });
      });
      list.sort((a, b) => a.order - b.order);
      setChapters(list);
      setChapterNumber(list.length + 1);
    } catch (err) {
      console.error("Error fetching chapters:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim()) return;

    setIsLoading(true);
    setError(null);
    try {
      const newBookId = `book-${Date.now()}`;
      const coverUrl = customCover.trim() || bookCover;
      const newBook: Book = {
        id: newBookId,
        title: bookTitle,
        image: coverUrl,
        synopsis: bookSynopsis,
        author: user?.displayName || "Author",
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, "books", newBookId), newBook);
      // Initialize book stats too
      await setDoc(doc(db, "book_stats", newBookId), {
        likesCount: 0,
        likedBy: []
      });

      setSuccessMessage("Book created successfully!");
      setIsCreatingBook(false);
      setBookTitle("");
      setBookSynopsis("");
      setCustomCover("");
      onRefreshBooks();
      // Auto select newly created book
      setSelectedBook(newBook);
    } catch (err: any) {
      setError(err.message || "Failed to create book.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveChapter = async () => {
    if (!selectedBook) return;
    if (!chapterTitle.trim()) {
      setError("Please provide a Chapter Title.");
      return;
    }

    const contentToSave = pasteMode === "rich" ? richContent : plainContent;
    if (!contentToSave.trim() || contentToSave === "<br>" || contentToSave === "<div><br></div>") {
      setError("Please paste your Google Docs content into the writing/paste area.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const chapId = editingChapter ? editingChapter.id : `chapter-${Date.now()}`;
      const chapterData = {
        title: chapterTitle,
        content: contentToSave,
        order: chapterNumber,
        createdAt: editingChapter ? editingChapter.createdAt : new Date().toISOString()
      };

      await setDoc(doc(db, "books", selectedBook.id, "chapters", chapId), chapterData);
      
      setSuccessMessage(editingChapter ? "Chapter updated!" : "Chapter published instantly!");
      setChapterTitle("");
      setPlainContent("");
      setRichContent("");
      if (richEditorRef.current) richEditorRef.current.innerHTML = "";
      
      setEditingChapter(null);
      fetchChapters(selectedBook.id);
      setActiveTab("chapters");
    } catch (err: any) {
      setError(err.message || "Failed to save chapter.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditChapterClick = (chap: Chapter) => {
    setEditingChapter(chap);
    setChapterTitle(chap.title);
    setChapterNumber(chap.order);
    if (chap.content.includes("<p>") || chap.content.includes("<div>")) {
      setPasteMode("rich");
      setRichContent(chap.content);
    } else {
      setPasteMode("plain");
      setPlainContent(chap.content);
      setRichContent(chap.content);
    }
    setActiveTab("compose");
  };

  const handleDeleteChapter = async (chapId: string) => {
    if (!selectedBook) return;
    if (!confirm("Are you sure you want to delete this chapter? This cannot be undone.")) return;

    setIsLoading(true);
    try {
      await deleteDoc(doc(db, "books", selectedBook.id, "chapters", chapId));
      setSuccessMessage("Chapter deleted.");
      fetchChapters(selectedBook.id);
    } catch (err: any) {
      setError(err.message || "Failed to delete chapter.");
    } finally {
      setIsLoading(false);
    }
  };

  // Convert plain text to beautiful paragraphs for preview/render
  const renderPlainParagraphs = (text: string) => {
    return text
      .split(/\n\s*\n/)
      .filter((p) => p.trim())
      .map((p, idx) => (
        <p key={idx} className="indent-8 text-justify mb-5 text-lg leading-relaxed font-serif text-gray-800">
          {p.trim()}
        </p>
      ));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-end font-sans">
      <motion.div 
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="w-full max-w-4xl bg-[#faf8f5] h-full shadow-2xl flex flex-col relative text-[#1a1a1a]"
      >
        {/* Header */}
        <div className="border-b border-gray-200/80 px-6 py-4 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            {selectedBook && (
              <button 
                onClick={() => {
                  if (activeTab === "compose") {
                    setActiveTab("chapters");
                  } else {
                    setSelectedBook(null);
                    setActiveTab("books");
                  }
                  setError(null);
                }}
                className="p-1.5 rounded-full hover:bg-gray-100 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
            )}
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand-orange animate-pulse" />
                <h2 className="font-display font-extrabold text-2xl tracking-tight">Creator Studio</h2>
              </div>
              <p className="text-xs text-gray-500 font-medium">
                {selectedBook ? `Managing: ${selectedBook.title}` : "Write, edit, and publish your drafts instantly"}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            {successMessage && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-4 rounded-xl mb-6 flex items-center gap-2 text-sm font-bold shadow-sm"
              >
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{successMessage}</span>
                {setTimeout(() => setSuccessMessage(null), 4000) && null}
              </motion.div>
            )}

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-rose-50 text-rose-800 border border-rose-200 p-4 rounded-xl mb-6 text-sm font-bold shadow-sm"
              >
                {error}
              </motion.div>
            )}

            {/* TAB 1: BOOK SELECTION */}
            {activeTab === "books" && (
              <motion.div 
                key="tab-books"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-extrabold text-lg text-gray-800">Select a novel to start editing drafts</h3>
                  {!isCreatingBook && (
                    <Button 
                      onClick={() => setIsCreatingBook(true)}
                      className="bg-[#1a1a1a] hover:bg-black text-white gap-2 rounded-full font-bold text-sm"
                    >
                      <Plus className="w-4 h-4" /> Create New Novel
                    </Button>
                  )}
                </div>

                {isCreatingBook && (
                  <motion.form 
                    onSubmit={handleCreateBook}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm space-y-4"
                  >
                    <h4 className="font-display font-bold text-base text-gray-800 flex items-center gap-1.5 border-b pb-2">
                      <BookOpen className="w-4 h-4 text-brand-orange" /> Book Credentials
                    </h4>
                    
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-gray-500">Title</Label>
                      <Input 
                        placeholder="e.g. Whispers of the Void"
                        value={bookTitle}
                        onChange={(e) => setBookTitle(e.target.value)}
                        required
                        className="bg-gray-50"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase tracking-wider text-gray-500">Synopsis / Description</Label>
                      <textarea 
                        placeholder="A captivating summary for your readers..."
                        value={bookSynopsis}
                        onChange={(e) => setBookSynopsis(e.target.value)}
                        rows={3}
                        className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
                      />
                    </div>

                    <div className="space-y-3">
                      <Label className="text-xs font-bold uppercase tracking-wider text-gray-500 block">Choose a Cover Template</Label>
                      <div className="grid grid-cols-6 gap-2">
                        {COVER_PRESETS.map((preset, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setBookCover(preset);
                              setCustomCover("");
                            }}
                            className={`relative h-20 rounded overflow-hidden border-2 transition-all ${
                              bookCover === preset && !customCover ? "border-brand-orange scale-105 shadow-md" : "border-transparent opacity-80"
                            }`}
                          >
                            <img src={preset} alt="Cover option" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                      
                      <div className="pt-2">
                        <span className="text-xs text-gray-400 font-bold uppercase tracking-wider block mb-1">Or paste custom Unsplash/Image URL</span>
                        <Input 
                          placeholder="https://images.unsplash.com/..."
                          value={customCover}
                          onChange={(e) => setCustomCover(e.target.value)}
                          className="bg-gray-50 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex gap-3 justify-end pt-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setIsCreatingBook(false)}
                        className="rounded-full"
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={isLoading}
                        className="bg-brand-orange hover:bg-brand-orange/95 text-white rounded-full font-bold"
                      >
                        {isLoading ? "Creating..." : "Create Novel File"}
                      </Button>
                    </div>
                  </motion.form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {books.map((book) => (
                    <motion.div 
                      key={book.id}
                      onClick={() => setSelectedBook(book)}
                      whileHover={{ scale: 1.02 }}
                      className="bg-white border border-gray-200/60 p-4 rounded-2xl shadow-sm flex gap-4 cursor-pointer hover:border-brand-orange/40 transition-all group"
                    >
                      <div className="w-16 h-24 rounded-lg overflow-hidden shrink-0 bg-gray-100 shadow-sm">
                        <img src={book.image} alt={book.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="font-display font-extrabold text-base text-gray-800 group-hover:text-brand-orange transition-colors">
                            {book.title}
                          </h4>
                          <p className="text-xs text-gray-500 line-clamp-2 mt-1 leading-relaxed">
                            {book.synopsis || "No synopsis details yet."}
                          </p>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-gray-400 font-bold tracking-wider uppercase">
                          <span>Draft System</span>
                          <span className="text-brand-orange flex items-center gap-1">Manage Drafts <ChevronRight className="w-3.5 h-3.5" /></span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* TAB 2: CHAPTER LIST */}
            {activeTab === "chapters" && selectedBook && (
              <motion.div 
                key="tab-chapters"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-gray-200/60 shadow-sm">
                  <div className="flex items-center gap-4">
                    <img src={selectedBook.image} alt={selectedBook.title} className="w-12 h-16 object-cover rounded shadow-sm" />
                    <div>
                      <h3 className="font-display font-extrabold text-lg">{selectedBook.title}</h3>
                      <p className="text-xs text-gray-500 font-medium">Manage draft chapters or publish new manuscripts</p>
                    </div>
                  </div>
                  <Button 
                    onClick={() => {
                      setEditingChapter(null);
                      setChapterTitle("");
                      setPlainContent("");
                      setRichContent("");
                      setChapterNumber(chapters.length + 1);
                      setActiveTab("compose");
                    }}
                    className="bg-[#1a1a1a] hover:bg-black text-white gap-2 rounded-full font-bold"
                  >
                    <Plus className="w-4 h-4" /> Add Chapter
                  </Button>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Published Draft Chapters</h4>
                  {isLoading ? (
                    <div className="text-center py-10 text-sm text-gray-400">Loading manuscripts...</div>
                  ) : chapters.length === 0 ? (
                    <div className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-10 text-center flex flex-col items-center gap-3">
                      <div className="p-3 bg-brand-cream/40 rounded-full text-brand-orange">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div>
                        <h5 className="font-display font-bold text-gray-700">No draft chapters published</h5>
                        <p className="text-xs text-gray-400 max-w-sm mt-1">Ready to sync from Google Docs? Click "Add Chapter" above and paste your masterpiece.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {chapters.map((chap) => (
                        <div 
                          key={chap.id}
                          className="bg-white border border-gray-200/80 p-4 rounded-xl flex items-center justify-between shadow-sm group hover:border-brand-orange/30 transition-all"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-brand-cream/30 text-brand-orange flex items-center justify-center font-bold font-mono text-sm">
                              {chap.order}
                            </span>
                            <div>
                              <h5 className="font-bold text-sm text-gray-800">{chap.title}</h5>
                              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-0.5">
                                Published: {new Date(chap.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={() => handleEditChapterClick(chap)}
                              className="p-1.5 rounded-lg text-gray-600 hover:text-black hover:bg-gray-100 transition-all cursor-pointer"
                              title="Edit Chapter"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => handleDeleteChapter(chap.id)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                              title="Delete Chapter"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* TAB 3: WRITE & GOOGLE DOCS PASTER */}
            {activeTab === "compose" && selectedBook && (
              <motion.div 
                key="tab-compose"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-5"
              >
                {/* Meta details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-gray-500">Chapter Title</Label>
                    <Input 
                      placeholder="e.g. Chapter 1: Whispers of Destiny"
                      value={chapterTitle}
                      onChange={(e) => setChapterTitle(e.target.value)}
                      className="bg-white font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-gray-500">Chapter Order</Label>
                    <Input 
                      type="number"
                      min={1}
                      value={chapterNumber}
                      onChange={(e) => setChapterNumber(parseInt(e.target.value) || 1)}
                      className="bg-white font-mono"
                    />
                  </div>
                </div>

                {/* Google Docs Instructions and Paste Option */}
                <div className="bg-brand-cream/30 border border-brand-orange/10 rounded-2xl p-4 flex gap-4 items-start">
                  <div className="p-2 bg-brand-orange/10 rounded-xl text-brand-orange shrink-0">
                    <Sparkles className="w-5 h-5 animate-pulse" />
                  </div>
                  <div className="text-xs">
                    <h5 className="font-bold text-gray-800">Google Docs Smart Paste Setup</h5>
                    <p className="text-gray-600 mt-1 leading-relaxed">
                      Simply select all (Ctrl+A / Cmd+A) and copy (Ctrl+C / Cmd+C) inside your Google Doc. 
                      Choose **Rich Text Mode** below to perfectly preserve bold, italics, underlines, and alignments!
                    </p>
                    
                    {/* Toggle Paste Modes */}
                    <div className="flex gap-3 mt-3">
                      <button
                        type="button"
                        onClick={() => setPasteMode("rich")}
                        className={`px-3 py-1 rounded-full border text-[11px] font-bold transition-all ${
                          pasteMode === "rich" 
                            ? "bg-brand-orange border-brand-orange text-white shadow-sm" 
                            : "bg-white text-gray-500 hover:bg-gray-50 border-gray-200"
                        }`}
                      >
                        Rich Text Mode (Recommended)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPasteMode("plain")}
                        className={`px-3 py-1 rounded-full border text-[11px] font-bold transition-all ${
                          pasteMode === "plain" 
                            ? "bg-brand-orange border-brand-orange text-white shadow-sm" 
                            : "bg-white text-gray-500 hover:bg-gray-50 border-gray-200"
                        }`}
                      >
                        Plain Text / Markdown Mode
                      </button>
                    </div>
                  </div>
                </div>

                {/* Editor vs Preview Header */}
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    {isPreviewing ? "Live Reader Preview" : "Google Doc Content Paste Area"}
                  </span>
                  
                  <button
                    type="button"
                    onClick={() => setIsPreviewing(!isPreviewing)}
                    className="text-xs font-bold text-brand-orange hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {isPreviewing ? (
                      <>Edit Manuscript</>
                    ) : (
                      <><Eye className="w-3.5 h-3.5" /> Toggle Reader Preview</>
                    )}
                  </button>
                </div>

                {/* Editor Pane */}
                <div className="relative border border-gray-200 rounded-2xl overflow-hidden shadow-inner bg-white min-h-[300px] flex flex-col">
                  {isPreviewing ? (
                    /* Reader Preview Mode */
                    <div className="flex-1 p-8 bg-[#fdfaf6] max-h-[450px] overflow-y-auto">
                      <div className="max-w-xl mx-auto">
                        <div className="text-center mb-8 border-b pb-4">
                          <span className="text-xs text-brand-orange uppercase tracking-widest font-bold">Chapter {chapterNumber}</span>
                          <h3 className="font-display font-extrabold text-3xl mt-1">{chapterTitle || "Untitled Chapter"}</h3>
                        </div>
                        {pasteMode === "rich" ? (
                          <div 
                            className="font-serif text-lg leading-relaxed text-gray-800 text-justify prose prose-stone"
                            dangerouslySetInnerHTML={{ __html: richContent || "<p className='text-gray-400 text-center py-10'>No content pasted yet.</p>" }}
                          />
                        ) : (
                          <div className="font-serif">
                            {plainContent ? renderPlainParagraphs(plainContent) : (
                              <p className="text-gray-400 text-center py-10 font-sans text-sm">No content pasted yet.</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Input Paste Mode */
                    <div className="flex-1 flex flex-col">
                      {pasteMode === "rich" ? (
                        <div 
                          ref={richEditorRef}
                          contentEditable
                          onInput={handleEditorInput}
                          className="flex-1 p-4 text-sm font-sans text-gray-800 focus:outline-none min-h-[350px] max-h-[450px] overflow-y-auto prose max-w-none"
                          placeholder="Paste your Google Doc content here directly..."
                          style={{ minHeight: "350px" }}
                        />
                      ) : (
                        <textarea
                          placeholder="Paste your Google Doc content as plain text or Markdown here..."
                          value={plainContent}
                          onChange={(e) => setPlainContent(e.target.value)}
                          className="flex-1 w-full p-4 text-sm font-mono text-gray-800 focus:outline-none min-h-[350px] max-h-[450px] overflow-y-auto resize-none border-none bg-transparent"
                        />
                      )}
                      
                      {/* Editor status */}
                      <div className="border-t border-gray-100 px-4 py-2 bg-gray-50/50 flex justify-between items-center text-[10px] text-gray-400 font-bold uppercase">
                        <span>
                          {pasteMode === "rich" 
                            ? "Paste formatting preserved (Bold/Italics supported)" 
                            : "Plain Text Mode - Double space paragraphs"}
                        </span>
                        <span>
                          Size: {pasteMode === "rich" ? richContent.length : plainContent.length} chars
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Save controls */}
                <div className="flex justify-between items-center pt-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setEditingChapter(null);
                      setActiveTab("chapters");
                      setError(null);
                    }}
                    className="rounded-full font-bold"
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleSaveChapter}
                    disabled={isLoading}
                    className="bg-[#1a1a1a] hover:bg-black text-white px-8 rounded-full font-bold flex items-center gap-2"
                  >
                    {isLoading ? "Saving Manuscript..." : editingChapter ? "Update Chapter" : "Publish Manuscript"}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
