import { initializeApp, getApp, getApps } from "firebase/app";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  updateProfile,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User
} from "firebase/auth";
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  increment, 
  collection, 
  getDocs,
  query,
  where,
  onSnapshot,
  arrayUnion,
  arrayRemove,
  deleteDoc
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBtss8kBJxMjB63BIooXoO2SQsv5SncXOc",
  authDomain: "integrated-cosmos-ncf5x.firebaseapp.com",
  projectId: "integrated-cosmos-ncf5x",
  storageBucket: "integrated-cosmos-ncf5x.firebasestorage.app",
  messagingSenderId: "895993386760",
  appId: "1:895993386760:web:9aa9740371f0b1a775febd"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app, "ai-studio-storyplatformui-2fcdef95-37a2-4d06-8ccc-072c1c24a1ab");

// Auth Exports & Helper functions
export { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  updateProfile,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged
};
export type { User };

// Firestore Helpers
export {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  increment,
  collection,
  getDocs,
  query,
  where,
  onSnapshot,
  arrayUnion,
  arrayRemove,
  deleteDoc
};
