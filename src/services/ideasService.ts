import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Idea, IdeaInput } from '../types/idea';

const IDEAS_COLLECTION = 'ideas';

function getDb() {
  if (!db) {
    throw new Error('Firestore is not configured. Add your Firebase credentials first.');
  }
  return db;
}

function normalizeIdeaInput(input: IdeaInput): IdeaInput {
  return {
    title: input.title.trim().slice(0, 200),
    details: input.details.slice(0, 20000),
  };
}

export function subscribeToUserIdeas(
  userId: string,
  onData: (ideas: Idea[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = getDb();
  // Query only by userId so Standard Firestore works out of the box using the automatic single-field index.
  const q = query(collection(firestore, IDEAS_COLLECTION), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Idea[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(data.userId ?? userId),
          title: String(data.title ?? 'Untitled Idea'),
          details: String(data.details ?? data.content ?? ''),
          archived: Boolean(data.archived),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });

      // Sort by most recently updated.
      items.sort((a, b) => {
        const aTime = a.updatedAt?.toMillis() ?? a.createdAt?.toMillis() ?? 0;
        const bTime = b.updatedAt?.toMillis() ?? b.createdAt?.toMillis() ?? 0;
        return bTime - aTime;
      });

      onData(items);
    },
    (err) => {
      onError(err);
    }
  );
}

export async function createIdea(userId: string, input: IdeaInput): Promise<string> {
  const firestore = getDb();
  const normalized = normalizeIdeaInput(input);
  if (!normalized.title) {
    throw new Error('Idea title is required.');
  }

  const docRef = await addDoc(collection(firestore, IDEAS_COLLECTION), {
    userId,
    ...normalized,
    archived: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function updateIdea(
  ideaId: string,
  input: IdeaInput,
  archived = false
): Promise<void> {
  const firestore = getDb();
  const normalized = normalizeIdeaInput(input);
  if (!normalized.title) {
    throw new Error('Idea title is required.');
  }

  await updateDoc(doc(firestore, IDEAS_COLLECTION, ideaId), {
    ...normalized,
    archived: Boolean(archived),
    updatedAt: serverTimestamp(),
  });
}

export async function setIdeaArchived(ideaId: string, archived: boolean): Promise<void> {
  const firestore = getDb();
  await updateDoc(doc(firestore, IDEAS_COLLECTION, ideaId), {
    archived: Boolean(archived),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteIdea(ideaId: string): Promise<void> {
  const firestore = getDb();
  await deleteDoc(doc(firestore, IDEAS_COLLECTION, ideaId));
}
