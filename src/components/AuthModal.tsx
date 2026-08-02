"use client";

import * as React from "react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  GoogleAuthProvider,
  db,
  doc,
  setDoc,
} from "../lib/firebase";

interface AuthModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  defaultMode?: "signup" | "login";
}

export function AuthModal({ isOpen, onOpenChange, defaultMode = "signup" }: AuthModalProps) {
  const [mode, setMode] = React.useState<"signup" | "login">(defaultMode);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  
  const id = React.useId();

  // Reset to default mode when modal is opened
  React.useEffect(() => {
    if (isOpen) {
      setMode(defaultMode);
      setError(null);
      setName("");
      setEmail("");
      setPassword("");
    }
  }, [isOpen, defaultMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (mode === "signup") {
        // Create user
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Update display name
        await updateProfile(user, { displayName: name });

        // Save profile in Firestore
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          displayName: name,
          email: email,
          createdAt: new Date().toISOString(),
          likedBooks: [],
        });
      } else {
        // Sign in
        await signInWithEmailAndPassword(auth, email, password);
      }
      onOpenChange(false);
    } catch (err: any) {
      console.error("Auth error:", err);
      // Clean up user-friendly error messages
      if (err.code === "auth/email-already-in-use") {
        setError("This email address is already in use.");
      } else if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        setError("Invalid email or password.");
      } else if (err.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else {
        setError(err.message || "An authentication error occurred.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Save user to firestore if not exists
      await setDoc(
        doc(db, "users", user.uid),
        {
          uid: user.uid,
          displayName: user.displayName || "Google Reader",
          email: user.email || "",
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      
      onOpenChange(false);
    } catch (err: any) {
      console.error("Google sign-in error:", err);
      if (err.code === "auth/popup-blocked") {
        setError("Pop-up blocked. Please enable pop-ups or click the 'Open in details' button to log in.");
      } else if (err.code === "auth/cancelled-popup-request") {
        setError("Sign-in cancelled.");
      } else {
        setError("Google authentication failed. If you are inside an iframe preview, please open the application in a new tab first!");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white text-[#1a1a1a]">
        <div className="flex flex-col items-center gap-2">
          <div
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-brand-cream/30"
            aria-hidden="true"
          >
            <svg
              className="stroke-brand-orange text-brand-orange"
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="3" />
              <path d="M16 8v16M12 12h8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <DialogHeader className="text-center">
            <DialogTitle className="text-center text-2xl font-display font-extrabold tracking-tight">
              {mode === "signup" ? "Create your Reader Account" : "Welcome Back"}
            </DialogTitle>
            <DialogDescription className="text-center font-sans text-sm text-gray-500">
              {mode === "signup"
                ? "Sign up to start reading my early drafts and custom novels."
                : "Log in to resume reading your saved stories."}
            </DialogDescription>
          </DialogHeader>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 border border-red-100 text-xs rounded-lg p-3 text-center font-medium leading-normal animate-shake">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-3">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-name`} className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Full name
                </Label>
                <Input
                  id={`${id}-name`}
                  placeholder="Jane Doe"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isLoading}
                  className="bg-gray-50 border-gray-200 focus:bg-white focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange rounded-lg transition-colors"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-email`} className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Email Address
              </Label>
              <Input
                id={`${id}-email`}
                placeholder="hi@yourcompany.com"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="bg-gray-50 border-gray-200 focus:bg-white focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange rounded-lg transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-password`} className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Password
              </Label>
              <Input
                id={`${id}-password`}
                placeholder="••••••••"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="bg-gray-50 border-gray-200 focus:bg-white focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange rounded-lg transition-colors"
              />
            </div>
          </div>

          <Button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-[#1a1a1a] hover:bg-black text-white py-2.5 rounded-lg text-sm font-bold transition-all duration-200 hover:scale-[1.01] flex items-center justify-center gap-2"
          >
            {isLoading ? "Please wait..." : mode === "signup" ? "Sign up" : "Log in"}
          </Button>
        </form>

        <div className="flex items-center gap-3 before:h-px before:flex-1 before:bg-gray-200 after:h-px after:flex-1 after:bg-gray-200 my-1">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Or</span>
        </div>

        <Button
          variant="outline"
          disabled={isLoading}
          className="w-full border-gray-200 hover:bg-gray-50 text-gray-700 font-sans font-bold flex items-center justify-center gap-2 rounded-lg"
          onClick={handleGoogleSignIn}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="#EA4335"
              d="M12 5.04c1.62 0 3.08.56 4.22 1.65l3.15-3.15C17.44 1.76 14.94 1 12 1 7.35 1 3.4 3.65 1.52 7.52l3.79 2.94C6.2 7.42 8.9 5.04 12 5.04z"
            />
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.81-.07-1.59-.2-2.34H12v4.44h6.44c-.28 1.48-1.12 2.74-2.38 3.58l3.69 2.87c2.16-1.99 3.41-4.91 3.41-8.55z"
            />
            <path
              fill="#FBBC05"
              d="M5.31 10.46a7.16 7.16 0 010-4.58L1.52 2.94A11.94 11.94 0 000 12c0 3.32.9 6.43 2.52 9.06l3.79-2.94a7.17 7.17 0 01-1-7.66z"
            />
            <path
              fill="#34A853"
              d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.69-2.87c-1.12.75-2.55 1.19-4.27 1.19-3.1 0-5.8-2.38-6.73-5.42L1.48 15.93C3.36 19.8 7.31 23.01 12 23.01z"
            />
          </svg>
          {isLoading ? "Connecting..." : "Continue with Google"}
        </Button>

        <p className="text-center text-xs text-gray-500 mt-2 font-sans">
          {mode === "signup" ? (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setMode("login")}
                className="font-bold text-brand-orange hover:underline focus:outline-none"
              >
                Log in
              </button>
            </>
          ) : (
            <>
              Don't have an account yet?{" "}
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="font-bold text-brand-orange hover:underline focus:outline-none"
              >
                Sign up
              </button>
            </>
          )}
        </p>

        <p className="text-center text-[10px] text-gray-400 font-sans mt-1">
          By continuing you agree to our{" "}
          <a className="underline hover:no-underline" href="#">
            Terms of Service
          </a>{" "}
          and{" "}
          <a className="underline hover:no-underline" href="#">
            Privacy Policy
          </a>
          .
        </p>
      </DialogContent>
    </Dialog>
  );
}
