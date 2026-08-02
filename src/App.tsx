import React, { useState, useEffect } from 'react';
import { Search, ChevronDown, Heart, LogOut, BookOpen, Star, UserCheck, Sparkles, Feather } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { BookDetailsModal } from './components/BookDetailsModal';
import { ReadingRoom } from './components/ReadingRoom';
import { CreatorStudio } from './components/CreatorStudio';
import { motion, AnimatePresence } from 'motion/react';
import { 
  auth, 
  onAuthStateChanged, 
  signOut, 
  db, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  increment, 
  arrayUnion, 
  arrayRemove, 
  collection, 
  onSnapshot,
  getDocs,
  User 
} from './lib/firebase';
import { Book, Chapter } from './types';

// Default starter books to seed the empty database
const DEFAULT_SEED_BOOKS = [
  { 
    id: 'book-1', 
    title: 'LOGOUT', 
    image: '/LOGOUT.png', 
    synopsis: 'When a digital lockdown traps millions inside the virtual sphere, an underground coder has to find the physical LOGOUT trigger before the mainframe performs a terminal system purge. A fast-paced tech-noir thriller.',
    author: 'Andrei'
  },
  { 
    id: 'book-2', 
    title: 'THE CASSIDY CHRONICLES', 
    image: 'https://images.unsplash.com/photo-1529335764857-3f1164d1cb24?auto=format&fit=crop&w=400&q=80', 
    synopsis: 'A galaxy on the brink of division. Captain Silas Cassidy discovers a derelict colony ship containing secrets that could rewrite stellar history—or incinerate the entire Outer Rim.',
    author: 'Andrei'
  },
  { 
    id: 'book-3', 
    title: 'DELILAH', 
    image: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=400&q=80', 
    synopsis: 'Delilah remembers everything except the last 24 hours. Armed with only an analog watch and a cryptic note, she embarks on a high-stakes investigation across a rainy neon-lit city.',
    author: 'Andrei'
  },
  { 
    id: 'book-4', 
    title: 'THE BLACK BOX', 
    image: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=400&q=80', 
    synopsis: 'Deep beneath the Atlantic, an exploration crew uncovers a mysterious obsidian container emitting a low-frequency pulse. It doesn’t belong to Earth, and it’s waking up.',
    author: 'Andrei'
  },
  { 
    id: 'book-5', 
    title: 'TRIGGER DISCIPLINE', 
    image: 'https://images.unsplash.com/photo-1510525009512-ad7fc13eefab?auto=format&fit=crop&w=400&q=80', 
    synopsis: 'A retired intelligence marksman gets drawn back into the fold when a mysterious target turns out to be his former protege. A gritty tale of loyalty, betrayal, and absolute precision.',
    author: 'Andrei'
  },
  { 
    id: 'book-6', 
    title: 'FACULTY', 
    image: 'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?auto=format&fit=crop&w=400&q=80', 
    synopsis: 'At an elite boarding school hidden deep in the Swiss Alps, the students discover the faculty aren’t teaching academic curricula—they’re conditioning the next generation of global assets.',
    author: 'Andrei'
  },
  { 
    id: 'book-7', 
    title: 'OF THE FLIES', 
    image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80', 
    synopsis: 'An intense ecological drama following a remote archipelago where a swarm of biomechanical insects begins altering the behavior of native wildlife and human settlers.',
    author: 'Andrei'
  }
];

interface NavbarProps {
  user: User | null;
  onOpenAuth: (mode: 'signup' | 'login') => void;
  onLogout: () => void;
  isCreator: boolean;
  onToggleCreatorMode: () => void;
  onOpenCreatorStudio: () => void;
}

function Navbar({ user, onOpenAuth, onLogout, isCreator, onToggleCreatorMode, onOpenCreatorStudio }: NavbarProps) {
  const [showDropdown, setShowDropdown] = useState(false);

  // Auto admin flag for Andrei or anyone testing
  const isAdmin = user?.email === "gracefulandrei@gmail.com" || isCreator;

  return (
    <motion.nav 
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-0 w-full bg-white z-40 border-b border-gray-100 px-4 md:px-8 py-3 flex items-center justify-between font-sans shadow-sm"
    >
      <div className="flex items-center gap-6">
        <a href="/" className="text-brand-orange font-display font-black text-3xl italic tracking-tighter hover:scale-105 transition-transform duration-200">
          A
        </a>
        
        <div className="hidden lg:flex items-center gap-6 text-sm font-medium text-gray-700">
          <button 
            onClick={() => {
              const el = document.getElementById("library");
              el?.scrollIntoView({ behavior: "smooth" });
            }}
            className="flex items-center gap-1 hover:text-black cursor-pointer transition-colors border-none bg-transparent font-bold text-sm"
          >
            My Novels <ChevronDown className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        <div className="hidden md:flex relative ml-4">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-full leading-5 bg-gray-50 placeholder-gray-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange sm:text-sm transition-all w-[300px]"
            placeholder="Search my stories..."
          />
        </div>
      </div>

      <div className="flex items-center gap-4 text-sm font-medium">
        {/* Creator Studio Shortcut */}
        {isAdmin && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpenCreatorStudio}
            className="bg-brand-cream/60 border border-brand-orange/20 hover:border-brand-orange text-brand-orange text-xs font-bold px-4 py-2 rounded-full cursor-pointer flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Feather className="w-3.5 h-3.5 animate-bounce" />
            <span>Creator Studio</span>
          </motion.button>
        )}

        {/* Creator Mode Simulator Toggle */}
        <div className="flex items-center gap-2 border border-gray-200/80 bg-gray-50 rounded-full px-3 py-1.5">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Writer Mode</span>
          <button 
            onClick={onToggleCreatorMode}
            className={`w-8 h-4 rounded-full transition-colors relative flex items-center cursor-pointer ${isCreator ? "bg-brand-orange" : "bg-gray-300"}`}
          >
            <span className={`w-3.5 h-3.5 rounded-full bg-white absolute top-[1px] transition-all shadow ${isCreator ? "left-[17px]" : "left-[1px]"}`} />
          </button>
        </div>

        <AnimatePresence mode="wait">
          {user ? (
            <motion.div 
              key="logged-in"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex items-center gap-3"
            >
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-xs text-gray-400 font-sans uppercase font-bold tracking-wider">Reader Account</span>
                <span className="text-sm font-bold text-gray-800">{user.displayName || user.email?.split('@')[0]}</span>
              </div>
              <div className="relative">
                <button 
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="w-10 h-10 rounded-full bg-brand-orange text-white flex items-center justify-center font-bold text-sm shadow-md hover:scale-105 transition-all duration-200 cursor-pointer overflow-hidden border border-brand-orange/10"
                >
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName || "Avatar"} className="w-full h-full object-cover" />
                  ) : (
                    (user.displayName?.[0] || user.email?.[0] || "U").toUpperCase()
                  )}
                </button>
                
                {showDropdown && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute right-0 mt-2 w-48 bg-white border border-gray-100 rounded-xl shadow-lg py-2 z-50 text-[#1a1a1a]"
                  >
                    <div className="px-4 py-2 border-b border-gray-100 text-xs text-gray-500 font-medium">
                      Signed in as <br />
                      <strong className="text-gray-800 break-all">{user.email}</strong>
                    </div>
                    <button 
                      onClick={() => {
                        setShowDropdown(false);
                        onLogout();
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center gap-2 text-sm text-red-600 font-medium transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="logged-out"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex items-center gap-4"
            >
              <button 
                onClick={() => onOpenAuth('login')}
                className="text-gray-700 hover:text-black cursor-pointer bg-transparent border-none font-medium transition-colors"
              >
                Log in
              </button>
              <button 
                onClick={() => onOpenAuth('signup')}
                className="text-white bg-[#1a1a1a] hover:bg-black px-4 py-2 rounded-full cursor-pointer transition-all duration-200 font-medium hover:shadow-md active:scale-95"
              >
                Sign Up
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  );
}

interface FloatingCardProps {
  avatar: string;
  username: string;
  text: string;
  likes: string;
  className?: string;
  delay?: number;
  yOffset?: number;
}

function FloatingCard({ avatar, username, text, likes, className = "", delay = 0, yOffset = 10 }: FloatingCardProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.8, y: 30 }}
      animate={{ 
        opacity: 1, 
        scale: 1, 
        y: [0, -yOffset, 0] 
      }}
      whileHover={{ 
        scale: 1.05, 
        y: -15, 
        boxShadow: "0 20px 40px -10px rgba(0,0,0,0.12)",
        zIndex: 40 
      }}
      transition={{
        opacity: { duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] },
        scale: { duration: 0.8, delay, type: "spring", stiffness: 100, damping: 15 },
        y: {
          repeat: Infinity,
          duration: 4.5 + Math.random() * 2,
          ease: "easeInOut",
          delay: delay + 0.8
        },
        type: "spring",
        stiffness: 400,
        damping: 25
      }}
      className={`absolute bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-4 w-[280px] flex flex-col gap-3 cursor-pointer ${className}`}
    >
      <div className="flex items-center gap-2">
        <img src={avatar} alt={username} className="w-8 h-8 rounded-full object-cover border border-gray-100" />
        <span className="font-bold text-sm text-gray-900">{username}</span>
      </div>
      <p className="text-sm text-gray-700 leading-snug">{text}</p>
      <div className="flex justify-end items-center gap-1 text-gray-500">
        <Heart className="w-4 h-4 text-brand-orange fill-brand-orange/10" />
        <span className="text-xs font-medium">{likes}</span>
      </div>
    </motion.div>
  );
}

interface HeroProps {
  user: User | null;
  onOpenAuth: (mode: 'signup' | 'login') => void;
}

const heroContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2,
    }
  }
};

const heroItemVariants = {
  hidden: { y: 40, opacity: 0 },
  visible: { 
    y: 0, 
    opacity: 1,
    transition: { type: "spring", stiffness: 80, damping: 15 }
  }
};

function Hero({ user, onOpenAuth }: HeroProps) {
  return (
    <section className="w-full min-h-screen px-4 md:px-12 lg:px-24 flex items-center pt-16">
      <div className="max-w-[1400px] mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <motion.div 
          variants={heroContainerVariants}
          initial="hidden"
          animate="visible"
          className="max-w-xl z-10"
        >
          {user && (
            <motion.div 
              variants={heroItemVariants}
              className="inline-flex items-center gap-2 bg-brand-orange/10 text-brand-orange px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider mb-6"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Authenticated Reader Space
            </motion.div>
          )}
          <motion.h1 
            variants={heroItemVariants}
            className="font-display font-extrabold text-5xl md:text-6xl lg:text-[72px] leading-[1.05] text-[#1a1a1a] mb-6 tracking-tight"
          >
            Step into my<br />stories. Read the<br />latest chapters.
          </motion.h1>
          <motion.p 
            variants={heroItemVariants}
            className="font-sans text-lg md:text-xl text-gray-800 mb-8 leading-relaxed max-w-lg"
          >
            Welcome to my official writer's space. Dive into early drafts, published novels, and exclusive manuscripts straight from my desk.
          </motion.p>
          <motion.div 
            variants={heroItemVariants}
            className="flex flex-col sm:flex-row items-start sm:items-center gap-6"
          >
            <button 
              onClick={() => {
                const section = document.getElementById("library");
                section?.scrollIntoView({ behavior: "smooth" });
              }}
              className="bg-[#1a1a1a] hover:bg-black text-white px-8 py-3.5 rounded-full font-bold text-lg transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer hover:shadow-lg flex items-center gap-2"
            >
              <BookOpen className="w-5 h-5" />
              Explore Library
            </button>
            <p className="font-sans font-bold text-[#1a1a1a] text-sm">
              {user ? (
                <span className="text-gray-500">Welcome back, <strong className="text-brand-orange">{user.displayName || user.email?.split('@')[0]}</strong>!</span>
              ) : (
                <>
                  Already have a reader account?{" "}
                  <button 
                    onClick={() => onOpenAuth('login')}
                    className="underline decoration-2 underline-offset-2 hover:text-brand-orange cursor-pointer bg-transparent border-none font-bold transition-colors"
                  >
                    Log in
                  </button>
                </>
              )}
            </p>
          </motion.div>
        </motion.div>

        <div className="relative h-[500px] w-full hidden lg:block">
          {/* Abstract background shape for the illustration */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 0.9, scale: 1.15 }}
            transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 right-[-10%] flex items-center justify-center"
          >
            <motion.svg 
              animate={{ rotate: 360 }}
              transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
              viewBox="0 0 500 500" 
              className="w-full h-full text-brand-orange/90 opacity-90"
            >
               <path fill="currentColor" d="M375.5,339.5Q282,429,157.5,398.5Q33,368,43.5,233Q54,98,172,66.5Q290,35,379.5,142.5Q469,250,375.5,339.5Z" />
               <path fill="#f26e22" d="M421.5,301.5Q380,353,308,401.5Q236,450,138.5,417.5Q41,385,55.5,274Q70,163,158,110.5Q246,58,342,88.5Q438,119,450.5,184.5Q463,250,421.5,301.5Z" style={{ mixBlendMode: 'multiply', opacity: 0.8 }} />
            </motion.svg>
            
            {/* Collage elements (simulated with standard images) */}
            <div className="absolute inset-0" style={{ mixBlendMode: 'overlay', opacity: 0.35 }}>
               <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" className="w-full h-full object-cover rounded-[100px]" alt="People reading collage" />
            </div>
          </motion.div>

          <FloatingCard 
            className="top-[15%] left-[-8%] z-20"
            avatar="https://images.unsplash.com/photo-1534528741775-53994a69daeb?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80"
            username="romantasygirli3"
            text="The tension between Elena and Julian in chapter 3 is insane! 😭"
            likes="95"
            delay={0.4}
            yOffset={12}
          />
          
          <FloatingCard 
            className="bottom-[25%] right-[8%] z-20"
            avatar="https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80"
            username="deleted_chapter"
            text="This fantasy world is incredibly built. I'm completely hooked!"
            likes="113"
            delay={0.7}
            yOffset={15}
          />
        </div>
      </div>
    </section>
  );
}

interface TrendingProps {
  user: User | null;
  books: Book[];
  bookStats: Record<string, { likesCount: number; likedBy: string[] }>;
  onOpenAuth: (mode: 'signup' | 'login') => void;
  onSelectBook: (book: Book) => void;
  onLike: (bookId: number) => void;
}

const trendingListVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    }
  }
};

const bookCardVariants = {
  hidden: { opacity: 0, y: 40, scale: 0.95 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { type: "spring", stiffness: 100, damping: 16 }
  }
};

function Trending({ user, books, bookStats, onOpenAuth, onSelectBook, onLike }: TrendingProps) {
  return (
    <section id="library" className="py-20 px-6 md:px-16 lg:px-24 w-full bg-transparent scroll-mt-20">
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4"
      >
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-orange block mb-2">Original Novels</span>
          <h2 className="font-display font-extrabold text-3xl md:text-4xl text-[#1a1a1a]">My Library & Works</h2>
        </div>
        <p className="text-sm text-gray-500 max-w-md font-sans">
          Click any book to read its synopsis, draft chapters, and sync your dynamic support with other readers.
        </p>
      </motion.div>
      
      <motion.div 
        variants={trendingListVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        className="flex flex-wrap gap-4 sm:gap-6 justify-center sm:justify-start"
      >
        {books.map((book) => {
          const stats = bookStats[book.id] || { likesCount: 0, likedBy: [] };
          const displayLikes = stats.likesCount;
          const isLiked = user ? stats.likedBy.includes(user.uid) : false;

          return (
            <motion.div 
              key={book.id} 
              variants={bookCardVariants}
              onClick={() => onSelectBook(book)}
              whileHover={{ 
                scale: 1.05, 
                y: -12,
                boxShadow: "0px 25px 50px -12px rgba(0,0,0,0.2)"
              }}
              transition={{ 
                type: "spring", 
                stiffness: 400, 
                damping: 20 
              }}
              className="w-[140px] h-[210px] sm:w-[200px] sm:h-[300px] rounded-none overflow-hidden relative group cursor-pointer shadow-md shrink-0 bg-gray-100"
            >
              <img 
                src={book.image} 
                alt={book.title}
                className="w-full h-full object-cover transform transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent transition-opacity duration-300 group-hover:opacity-90"></div>
              
              {/* Heart and Realtime Like indicators on Top Right */}
              <div className="absolute top-3 right-3 z-10">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!user) {
                      onOpenAuth('login');
                    } else {
                      const idNum = parseInt(book.id.replace("book-", "")) || 0;
                      onLike(idNum);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-full backdrop-blur-md text-xs font-bold shadow-sm transition-all duration-200 border-none cursor-pointer ${
                    isLiked 
                      ? 'bg-brand-orange text-white' 
                      : 'bg-black/40 text-white hover:bg-black/60'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : 'text-white'}`} />
                  <span>{displayLikes}</span>
                </button>
              </div>

              <div className="absolute bottom-0 left-0 p-4 w-full transform transition-transform duration-300 group-hover:-translate-y-1">
                <p className="text-white font-display font-bold text-sm sm:text-base tracking-wide leading-tight">{book.title}</p>
                <div className="flex items-center gap-1.5 mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <Star className="w-3 h-3 text-brand-orange fill-brand-orange" />
                  <span className="text-[10px] text-gray-300 font-sans tracking-wider uppercase font-bold">
                    Read Chapters
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');
  const [books, setBooks] = useState<Book[]>([]);
  const [bookStats, setBookStats] = useState<Record<string, { likesCount: number; likedBy: string[] }>>({});
  
  // Navigation states
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [activeReadingChapter, setActiveReadingChapter] = useState<any | null>(null);
  const [isCreatorStudioOpen, setIsCreatorStudioOpen] = useState(false);
  const [isCreatorModeSimulated, setIsCreatorModeSimulated] = useState(false);

  // 1. Subscribe to Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  // 2. Subscribe to Real-time books collection in Firestore
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "books"), (snapshot) => {
      const list: Book[] = [];
      snapshot.forEach((doc) => {
        const d = doc.data();
        list.push({
          id: doc.id,
          title: d.title || "",
          image: d.image || "",
          synopsis: d.synopsis || "",
          author: d.author || "Andrei",
          createdAt: d.createdAt || ""
        });
      });

      if (snapshot.empty) {
        // Auto-seed books into Firestore if the database is newly provisioned
        seedBooksDatabase();
      } else {
        // Sort to maintain layout consistency
        list.sort((a, b) => {
          const idA = parseInt(a.id.replace("book-", "")) || 0;
          const idB = parseInt(b.id.replace("book-", "")) || 0;
          return idA - idB;
        });
        setBooks(list);
      }
    });

    return () => unsubscribe();
  }, []);

  // 3. Subscribe to Firestore database snapshot for book stats
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "book_stats"), (snapshot) => {
      const stats: Record<string, { likesCount: number; likedBy: string[] }> = {};
      snapshot.forEach((doc) => {
        const data = doc.data();
        stats[doc.id] = {
          likesCount: data.likesCount || 0,
          likedBy: data.likedBy || [],
        };
      });
      setBookStats(stats);
    });
    return () => unsubscribe();
  }, []);

  const seedBooksDatabase = async () => {
    console.log("Seeding books to Firestore...");
    try {
      for (const b of DEFAULT_SEED_BOOKS) {
        await setDoc(doc(db, "books", b.id), b);
        // Initialize corresponding stats
        await setDoc(doc(db, "book_stats", b.id), {
          likesCount: 0,
          likedBy: []
        });
      }
    } catch (err) {
      console.error("Failed to seed books collection:", err);
    }
  };

  const handleOpenAuth = (mode: 'signup' | 'login') => {
    setAuthMode(mode);
    setIsAuthOpen(true);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Error signing out:", err);
    }
  };

  const handleLike = async (bookIdNum: number) => {
    if (!user) {
      handleOpenAuth('login');
      return;
    }

    const bId = `book-${bookIdNum}`;
    const bookDocRef = doc(db, "book_stats", bId);
    const stats = bookStats[bId] || { likesCount: 0, likedBy: [] };
    const isLiked = stats.likedBy.includes(user.uid);

    try {
      if (isLiked) {
        await updateDoc(bookDocRef, {
          likesCount: increment(-1),
          likedBy: arrayRemove(user.uid)
        });
      } else {
        const docSnap = await getDoc(bookDocRef);
        if (!docSnap.exists()) {
          await setDoc(bookDocRef, {
            likesCount: 1,
            likedBy: [user.uid]
          });
        } else {
          await updateDoc(bookDocRef, {
            likesCount: increment(1),
            likedBy: arrayUnion(user.uid)
          });
        }
      }
    } catch (err) {
      console.error("Error toggling support like:", err);
    }
  };

  return (
    <div className="min-h-screen bg-brand-cream selection:bg-brand-orange selection:text-white flex flex-col overflow-x-hidden">
      
      {/* Immersive Reader Workspace Stage */}
      {activeReadingChapter && selectedBook ? (
        <ReadingRoom 
          chapter={activeReadingChapter} 
          book={selectedBook} 
          onBackToBook={() => setActiveReadingChapter(null)} 
        />
      ) : (
        /* Standard Landing / Discovery Portal */
        <>
          <Navbar 
            user={user} 
            onOpenAuth={handleOpenAuth} 
            onLogout={handleLogout} 
            isCreator={isCreatorModeSimulated}
            onToggleCreatorMode={() => setIsCreatorModeSimulated(!isCreatorModeSimulated)}
            onOpenCreatorStudio={() => setIsCreatorStudioOpen(true)}
          />
          <main className="flex-1 flex flex-col">
            <Hero user={user} onOpenAuth={handleOpenAuth} />
            <Trending 
              user={user} 
              books={books.length > 0 ? books : DEFAULT_SEED_BOOKS.map(b => ({ ...b, id: b.id } as Book))} 
              bookStats={bookStats} 
              onOpenAuth={handleOpenAuth} 
              onSelectBook={(book) => setSelectedBook(book)}
              onLike={handleLike} 
            />
          </main>
        </>
      )}

      {/* MODALS & SYSTEM PORTALS */}
      <AnimatePresence>
        {selectedBook && !activeReadingChapter && (
          <BookDetailsModal 
            book={selectedBook}
            user={user}
            bookStats={bookStats[selectedBook.id] || null}
            onClose={() => setSelectedBook(null)}
            onLike={handleLike}
            onReadChapter={(chapter) => setActiveReadingChapter(chapter)}
            onOpenCreatorStudio={() => {
              setIsCreatorStudioOpen(true);
            }}
          />
        )}

        {isCreatorStudioOpen && (
          <CreatorStudio 
            user={user}
            books={books}
            onClose={() => setIsCreatorStudioOpen(false)}
            onRefreshBooks={() => {}}
          />
        )}
      </AnimatePresence>

      <AuthModal isOpen={isAuthOpen} onOpenChange={setIsAuthOpen} defaultMode={authMode} />
    </div>
  );
}
