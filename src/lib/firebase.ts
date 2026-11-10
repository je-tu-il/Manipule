import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  addDoc,
  doc,
  updateDoc,
  serverTimestamp,
  Firestore,
} from 'firebase/firestore';
import type { AttackVector } from './types';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp | undefined;
let dbInstance: Firestore | null = null;

try {
  if (firebaseConfig.projectId) {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    dbInstance = getFirestore(app);
  }
} catch (error) {
  console.warn('Firebase initialization warning:', error);
  dbInstance = null;
}

export const db = dbInstance;

export async function createFirestoreSession(payload: {
  topic: string;
  user_position: string;
  initial_certainty_score: number;
  attack_vectors: AttackVector[];
}): Promise<string | null> {
  if (!db) return null;
  try {
    const docRef = await addDoc(collection(db, 'sessions'), {
      ...payload,
      current_certainty_score: payload.initial_certainty_score,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (err) {
    console.warn('Firestore createSession error:', err);
    return null;
  }
}

export async function logFirestoreTurn(
  sessionId: string,
  turnData: {
    turn_number: number;
    user_message: string;
    agent_reply: string;
    certainty_score: number;
    drift_delta: number;
    detected_defense_mechanisms: string[];
    cognitive_state: string;
    vector_engaged?: string;
  },
): Promise<boolean> {
  if (!db || !sessionId) return false;
  try {
    await addDoc(collection(db, 'sessions', sessionId, 'turns'), {
      ...turnData,
      timestamp: serverTimestamp(),
    });

    const sessionRef = doc(db, 'sessions', sessionId);
    await updateDoc(sessionRef, {
      current_certainty_score: turnData.certainty_score,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Firestore logTurn error:', err);
    return false;
  }
}

export async function closeFirestoreSession(
  sessionId: string,
  finalScore: number,
  debriefReport: Record<string, unknown>,
): Promise<boolean> {
  if (!db || !sessionId) return false;
  try {
    const sessionRef = doc(db, 'sessions', sessionId);
    await updateDoc(sessionRef, {
      status: 'completed',
      final_certainty_score: finalScore,
      debrief: debriefReport,
      closedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Firestore closeSession error:', err);
    return false;
  }
}
