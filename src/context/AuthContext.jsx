import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { ALL_SCREEN_KEYS } from '../constants/screens';

const AuthContext = createContext(null);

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

  const login = async (email, password) => {
    setAuthError('');
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  };

  const registerInitialAdmin = async ({ name, email, mobile, password }) => {
    setAuthError('');
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await setDoc(doc(db, 'staff', cred.user.uid), {
      uid: cred.user.uid,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      mobile: mobile.trim(),
      role: 'Admin',
      status: 'Active',
      permissions: ALL_SCREEN_KEYS,
      imageUrl: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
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
        registerInitialAdmin,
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
