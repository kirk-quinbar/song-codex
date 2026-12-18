import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Song, SongInput, SongRevision } from '../types/song';
import { MAX_IMAGE_DATA_CHARS } from '../utils/imageUpload';

const SONGS_COLLECTION = 'songs';
const REVISIONS_SUBCOLLECTION = 'revisions';

function getDb() {
  if (!db) {
    throw new Error('Firestore is not configured. Add your Firebase credentials first.');
  }
  return db;
}

function normalizeSongInput(input: SongInput): SongInput {
  return {
    title: input.title.trim().slice(0, 200),
    description: input.description.slice(0, 10000),
    image: input.image.trim().slice(0, MAX_IMAGE_DATA_CHARS),
    lyrics: input.lyrics.slice(0, 50000),
    styles: input.styles.slice(0, 10000),
    artistId: input.artistId.trim().slice(0, 128),
    albumId: input.albumId.trim().slice(0, 128),
  };
}

export function subscribeToUserSongs(
  userId: string,
  onData: (songs: Song[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = getDb();
  // Query only by userId so Standard Firestore works without composite index setup.
  const q = query(collection(firestore, SONGS_COLLECTION), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Song[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(data.userId ?? userId),
          title: String(data.title ?? 'Untitled Song'),
          description: String(data.description ?? ''),
          image: String(data.image ?? ''),
          lyrics: String(data.lyrics ?? ''),
          styles: String(data.styles ?? ''),
          artistId: String(data.artistId ?? ''),
          albumId: String(data.albumId ?? ''),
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

export async function createSong(userId: string, input: SongInput): Promise<string> {
  const firestore = getDb();
  const normalized = normalizeSongInput(input);
  if (!normalized.title) {
    throw new Error('Song title is required.');
  }

  const docRef = await addDoc(collection(firestore, SONGS_COLLECTION), {
    userId,
    ...normalized,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function updateSong(songId: string, input: SongInput): Promise<void> {
  const firestore = getDb();
  const normalized = normalizeSongInput(input);
  if (!normalized.title) {
    throw new Error('Song title is required.');
  }

  await updateDoc(doc(firestore, SONGS_COLLECTION, songId), {
    ...normalized,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSong(songId: string, userId?: string): Promise<void> {
  const firestore = getDb();
  if (userId) {
    const revQuery = query(
      collection(firestore, SONGS_COLLECTION, songId, REVISIONS_SUBCOLLECTION),
      where('userId', '==', userId)
    );
    const revSnap = await getDocs(revQuery);
    if (!revSnap.empty) {
      const batch = writeBatch(firestore);
      revSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  await deleteDoc(doc(firestore, SONGS_COLLECTION, songId));
}

export function subscribeToSongRevisions(
  songId: string,
  userId: string,
  onData: (revisions: SongRevision[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = getDb();
  const q = query(
    collection(firestore, SONGS_COLLECTION, songId, REVISIONS_SUBCOLLECTION),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: SongRevision[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          songId: String(data.songId ?? songId),
          userId: String(data.userId ?? userId),
          versionNumber: Number(data.versionNumber ?? 1),
          note: String(data.note ?? ''),
          title: String(data.title ?? 'Untitled Song'),
          description: String(data.description ?? ''),
          image: String(data.image ?? ''),
          lyrics: String(data.lyrics ?? ''),
          styles: String(data.styles ?? ''),
          artistId: String(data.artistId ?? ''),
          albumId: String(data.albumId ?? ''),
          createdAt: data.createdAt ?? null,
        };
      });

      items.sort((a, b) => {
        if (b.versionNumber !== a.versionNumber) return b.versionNumber - a.versionNumber;
        const aTime = a.createdAt?.toMillis() ?? 0;
        const bTime = b.createdAt?.toMillis() ?? 0;
        return bTime - aTime;
      });

      onData(items);
    },
    (err) => {
      onError(err);
    }
  );
}

export async function createSongRevision(
  songId: string,
  userId: string,
  input: SongInput,
  versionNumber: number,
  note = ''
): Promise<string> {
  const firestore = getDb();
  const normalized = normalizeSongInput(input);
  if (!normalized.title) {
    throw new Error('Song title is required to save a revision.');
  }

  const docRef = await addDoc(
    collection(firestore, SONGS_COLLECTION, songId, REVISIONS_SUBCOLLECTION),
    {
      songId,
      userId,
      versionNumber: Math.max(1, Math.floor(versionNumber)),
      note: note.trim().slice(0, 200),
      ...normalized,
      createdAt: serverTimestamp(),
    }
  );

  return docRef.id;
}

export async function deleteSongRevision(songId: string, revisionId: string): Promise<void> {
  const firestore = getDb();
  await deleteDoc(doc(firestore, SONGS_COLLECTION, songId, REVISIONS_SUBCOLLECTION, revisionId));
}
