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
import type { Album, AlbumInput } from '../types/album';
import { MAX_IMAGE_DATA_CHARS } from '../utils/imageUpload';

const ALBUMS_COLLECTION = 'albums';

function getDb() {
  if (!db) {
    throw new Error('Firestore is not configured. Add your Firebase credentials first.');
  }
  return db;
}

function normalizeAlbumInput(input: AlbumInput): AlbumInput {
  return {
    title: input.title.trim().slice(0, 200),
    description: input.description.slice(0, 10000),
    image: input.image.trim().slice(0, MAX_IMAGE_DATA_CHARS),
    artistId: input.artistId.trim().slice(0, 128),
  };
}

export function subscribeToUserAlbums(
  userId: string,
  onData: (albums: Album[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = getDb();
  // Query only by userId so Standard Firestore works without composite index setup.
  const q = query(collection(firestore, ALBUMS_COLLECTION), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Album[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(data.userId ?? userId),
          title: String(data.title ?? 'Untitled Album'),
          description: String(data.description ?? ''),
          image: String(data.image ?? ''),
          artistId: String(data.artistId ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });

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

export async function createAlbum(userId: string, input: AlbumInput): Promise<string> {
  const firestore = getDb();
  const normalized = normalizeAlbumInput(input);
  if (!normalized.title) {
    throw new Error('Album title is required.');
  }

  const docRef = await addDoc(collection(firestore, ALBUMS_COLLECTION), {
    userId,
    ...normalized,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function updateAlbum(albumId: string, input: AlbumInput): Promise<void> {
  const firestore = getDb();
  const normalized = normalizeAlbumInput(input);
  if (!normalized.title) {
    throw new Error('Album title is required.');
  }

  await updateDoc(doc(firestore, ALBUMS_COLLECTION, albumId), {
    ...normalized,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteAlbum(albumId: string): Promise<void> {
  const firestore = getDb();
  await deleteDoc(doc(firestore, ALBUMS_COLLECTION, albumId));
}
