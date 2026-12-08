import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: 'AIzaSyDXxnMAaYTatSbss8VK_8SUp_w54B38DtU',
  authDomain: 'sairam-pesticides.firebaseapp.com',
  projectId: 'sairam-pesticides',
  storageBucket: 'sairam-pesticides.firebasestorage.app',
  messagingSenderId: '709410754334',
  appId: '1:709410754334:web:9c60f1123cdf9ca708830f',
  measurementId: 'G-7L0XT2KQ1F',
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Secondary app instance used exclusively to create Staff/Sub-Admin auth accounts
// without signing out the currently logged-in Admin.
export function getSecondaryAuth() {
  const existing = getApps().find((a) => a.name === 'secondary-staff-creator');
  const secApp = existing || initializeApp(firebaseConfig, 'secondary-staff-creator');
  return getAuth(secApp);
}
