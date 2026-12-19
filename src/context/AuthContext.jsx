import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const AuthContext = createContext(null);

export function resolveStaffAuthEmail(idOrEmail) {
  const cleaned = String(idOrEmail || '').trim().toLowerCase();
  if (cleaned.includes('@')) return cleaned;
  const sanitized = cleaned.replace(/\s+/g, '');
  return `${sanitized}@staff.sairampesticides.com`;
}

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [staffProfile, setStaffProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let unsubStaff = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (unsubStaff) {
        unsubStaff();
        unsubStaff = null;
      }

      if (!user) {
        setStaffProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      unsubStaff = onSnapshot(
        doc(db, 'staff', user.uid),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            setStaffProfile({ id: snap.id, ...data });
            setAuthError('');
          } else {
            setStaffProfile(null);
            setAuthError('No Admin or Staff profile found for this account.');
          }
          setLoading(false);
        },
        (err) => {
          console.error('Staff listener error:', err);
          setAuthError(err.message);
          setLoading(false);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubStaff) unsubStaff();
    };
  }, []);

  const login = async (idOrEmail, password) => {
    setAuthError('');
    const authEmail = resolveStaffAuthEmail(idOrEmail);
    const cred = await signInWithEmailAndPassword(auth, authEmail, password);
    return cred.user;
  };

  const logout = async () => {
    await signOut(auth);
    setStaffProfile(null);
  };

  const isActive = staffProfile?.status === 'Active';
  const permissions = Array.isArray(staffProfile?.permissions)
    ? staffProfile.permissions
    : [];

  const hasPermission = (screenKey) => {
    if (!staffProfile || !isActive) return false;
    return staffProfile.role === 'Admin' || permissions.includes(screenKey);
  };

  const firstPermittedPath = () => {
    if (!permissions.length) return '/login';
    const firstKey = permissions[0];
    if (firstKey === 'home') return '/home';
    return null;
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        staffProfile,
        loading,
        authError,
        isActive,
        permissions,
        hasPermission,
        firstPermittedPath,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
