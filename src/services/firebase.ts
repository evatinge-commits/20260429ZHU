import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, collection, addDoc, getDocs, query, where, orderBy, deleteDoc } from 'firebase/firestore';
import { StudyRecord } from '../types';

let db: any = null;
let auth: any = null;

const initializeFirebase = async () => {
  try {
    // Vite supports importing JSON files
    // @ts-ignore
    const firebaseConfig = await import('../../firebase-applet-config.json');
    if (firebaseConfig && firebaseConfig.default) {
      const app = initializeApp(firebaseConfig.default);
      db = getFirestore(app, firebaseConfig.default.firestoreDatabaseId);
      auth = getAuth();
      
      const testConnection = async () => {
        try {
          await getDocFromServer(doc(db, 'test', 'connection'));
        } catch (error: any) {
          if (error.message.includes('the client is offline')) {
            console.error("Please check your Firebase configuration.");
          }
        }
      };
      testConnection();
    }
  } catch (e) {
    console.warn("Firebase not configured or restricted. Falling back to localStorage.");
  }
};

initializeFirebase();

export async function saveStudyRecord(record: Omit<StudyRecord, 'id'>): Promise<string> {
  if (db && auth.currentUser) {
    const docRef = await addDoc(collection(db, 'study_records'), {
      ...record,
      userId: auth.currentUser.uid,
    });
    return docRef.id;
  } else {
    const history = JSON.parse(localStorage.getItem('study_records') || '[]');
    const id = Math.random().toString(36).substr(2, 9);
    history.unshift({ ...record, id });
    localStorage.setItem('study_records', JSON.stringify(history));
    return id;
  }
}

export async function getStudyRecords(): Promise<StudyRecord[]> {
  if (db && auth.currentUser) {
    const q = query(
      collection(db, 'study_records'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as StudyRecord));
  } else {
    return JSON.parse(localStorage.getItem('study_records') || '[]');
  }
}

export async function removeStudyRecord(id: string): Promise<void> {
  if (db && auth.currentUser) {
    await deleteDoc(doc(db, 'study_records', id));
  } else {
    const history = JSON.parse(localStorage.getItem('study_records') || '[]');
    const updated = history.filter((r: any) => r.id !== id);
    localStorage.setItem('study_records', JSON.stringify(updated));
  }
}

export { auth, db };
