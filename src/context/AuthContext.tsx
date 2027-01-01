import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { AccessRoleType, ADMIN_EMAIL } from '../types';
import { auth, db, googleProvider } from '../lib/firebase';

const UNAUTHORIZED_MSG =
  'এই অ্যাকাউন্টের লগইন করার অনুমতি নেই। শুধুমাত্র অ্যাডমিন কর্তৃক অনুমোদিত অ্যাডমিন ও মডারেটররাই লগইন করতে পারবেন।';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  role: AccessRoleType | null;
  isPrimaryAdmin: boolean;
  isAdmin: boolean;
  isModerator: boolean;
  isStaff: boolean;
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function resolveAuthorizedRole(candidate: User): Promise<{
  role: AccessRoleType | null;
  isPrimaryAdmin: boolean;
}> {
  if (!candidate.emailVerified || !candidate.email) {
    return { role: null, isPrimaryAdmin: false };
  }

  const emailLower = candidate.email.trim().toLowerCase();
  if (emailLower === ADMIN_EMAIL.toLowerCase()) {
    return { role: 'admin', isPrimaryAdmin: true };
  }

  try {
    const roleSnap = await getDoc(doc(db, 'accessRoles', emailLower));
    if (roleSnap.exists()) {
      const data = roleSnap.data() as { role?: string };
      if (data.role === 'admin' || data.role === 'moderator') {
        return { role: data.role, isPrimaryAdmin: false };
      }
    }
  } catch {
    // Fall through to legacy UID admin check
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', candidate.uid));
    if (adminSnap.exists()) {
      return { role: 'admin', isPrimaryAdmin: false };
    }
  } catch {
    // Not authorized
  }

  return { role: null, isPrimaryAdmin: false };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<AccessRoleType | null>(null);
  const [isPrimaryAdmin, setIsPrimaryAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setUser(null);
        setRole(null);
        setIsPrimaryAdmin(false);
        setAuthReady(true);
        return;
      }

      const resolved = await resolveAuthorizedRole(nextUser);
      if (!resolved.role) {
        setUser(null);
        setRole(null);
        setIsPrimaryAdmin(false);
        setAuthError(UNAUTHORIZED_MSG);
        setAuthReady(true);
        try {
          await signOut(auth);
        } catch {
          // Ignore sign-out error
        }
        return;
      }

      setUser(nextUser);
      setRole(resolved.role);
      setIsPrimaryAdmin(resolved.isPrimaryAdmin);
      setAuthError(null);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const resolved = await resolveAuthorizedRole(cred.user);
      if (!resolved.role) {
        await signOut(auth);
        setUser(null);
        setRole(null);
        setIsPrimaryAdmin(false);
        setAuthError(UNAUTHORIZED_MSG);
      } else {
        setUser(cred.user);
        setRole(resolved.role);
        setIsPrimaryAdmin(resolved.isPrimaryAdmin);
      }
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError('ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।');
      } else {
        setAuthError('Google দিয়ে লগইন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const logOut = async () => {
    setAuthError(null);
    await signOut(auth);
    setUser(null);
    setRole(null);
    setIsPrimaryAdmin(false);
  };

  const isAdmin = role === 'admin';
  const isModerator = role === 'moderator';
  const isStaff = isAdmin || isModerator;

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        role,
        isPrimaryAdmin,
        isAdmin,
        isModerator,
        isStaff,
        authError,
        signingIn,
        signInWithGoogle,
        logOut,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
