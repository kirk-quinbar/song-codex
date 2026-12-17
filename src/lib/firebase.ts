import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

export interface FirebaseConfigValues {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

const LOCAL_CONFIG_KEY = 'songcodex-firebase-config';

function readLocalOverride(): Partial<FirebaseConfigValues> {
  try {
    const raw = localStorage.getItem(LOCAL_CONFIG_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<FirebaseConfigValues>;
  } catch {
    return {};
  }
}

export function getActiveFirebaseConfig(): FirebaseConfigValues {
  const override = readLocalOverride();
  return {
    apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || override.apiKey || '').trim(),
    authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || override.authDomain || '').trim(),
    projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID || override.projectId || '').trim(),
    storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || override.storageBucket || '').trim(),
    messagingSenderId: (
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
      override.messagingSenderId ||
      ''
    ).trim(),
    appId: (import.meta.env.VITE_FIREBASE_APP_ID || override.appId || '').trim(),
    measurementId: (
      import.meta.env.VITE_FIREBASE_MEASUREMENT_ID ||
      override.measurementId ||
      ''
    ).trim(),
  };
}

export function isFirebaseConfigured(): boolean {
  const cfg = getActiveFirebaseConfig();
  return Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId);
}

export function saveLocalFirebaseConfig(config: FirebaseConfigValues): void {
  localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(config));
}

export function hasLocalFirebaseConfig(): boolean {
  try {
    return Boolean(localStorage.getItem(LOCAL_CONFIG_KEY));
  } catch {
    return false;
  }
}

export function clearLocalFirebaseConfig(): void {
  localStorage.removeItem(LOCAL_CONFIG_KEY);
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured()) {
  const config = getActiveFirebaseConfig();
  app = getApps().length > 0 ? getApps()[0] : initializeApp(config);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { app, auth, db, googleProvider };
