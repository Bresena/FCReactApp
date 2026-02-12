import {
    User,
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut,
    type Auth,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { ReactNode, createContext, useContext, useEffect, useMemo, useState } from 'react';

import { db, auth as firebaseAuth } from '@/lib/firebase';

const auth: Auth = firebaseAuth;

export type UserRole = 'admin' | 'user';

type AuthContextValue = {
  user: User | null;
  role: UserRole | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

export const ADMIN_EMAILS = ['admin@example.com'];

export function isAdminEmail(email?: string | null) {
  return ADMIN_EMAILS.includes(normalizeEmail(email));
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function normalizeEmail(email?: string | null) {
  return (email ?? '').trim().toLowerCase();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (!firebaseUser) {
        setRole(null);
        setInitializing(false);
        return;
      }

      const email = normalizeEmail(firebaseUser.email);
      const isAdmin = isAdminEmail(email);
      
      // Determine role based on email - this is the source of truth
      const finalRole: UserRole = isAdmin ? 'admin' : 'user';
      setRole(finalRole);

      // Update Firestore user document in background (non-blocking)
      const userRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = {
        email,
        role: finalRole,
        lastLogin: serverTimestamp(),
      };

      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          // Update existing document
          await updateDoc(userRef, userDoc);
        } else {
          // Create new document
          await setDoc(userRef, { ...userDoc, createdAt: serverTimestamp() });
        }
      } catch (error) {
        // Silently fail - auth state is already set correctly
      } finally {
        setInitializing(false);
      }
    });

    return unsubscribe;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role,
      initializing,
      login: async (email: string, password: string) => {
        await signInWithEmailAndPassword(auth, email, password);
      },
      register: async (email: string, password: string) => {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        const emailValue = normalizeEmail(result.user.email);
        const isAdmin = isAdminEmail(emailValue);
        setDoc(doc(db, 'users', result.user.uid), {
          email: emailValue,
          role: isAdmin ? 'admin' : 'user',
          createdAt: serverTimestamp(),
        }).catch(() => {
          // Non-blocking: Firestore may be offline; auth state will still be valid.
        });
      },
      logout: async () => {
        await signOut(auth);
      },
    }),
    [user, role, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
