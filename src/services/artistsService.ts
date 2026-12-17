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
import type { Artist, ArtistInput, ArtistMember } from '../types/artist';

const ARTISTS_COLLECTION = 'artists';
export const MAX_ARTIST_MEMBERS = 20;
export const MAX_ARTIST_IMAGE_CHARS = 200000;

function getDb() {
  if (!db) {
    throw new Error('Firestore is not configured. Add your Firebase credentials first.');
  }
  return db;
}

function normalizeMembers(members: ArtistMember[]): ArtistMember[] {
  return members
    .map((m) => ({
      name: m.name.trim().slice(0, 120),
      title: m.title.trim().slice(0, 120),
    }))
    .filter((m) => m.name.length > 0)
    .slice(0, MAX_ARTIST_MEMBERS);
}

function normalizeArtistInput(input: ArtistInput): ArtistInput {
  return {
    artistName: input.artistName.trim().slice(0, 200),
    artistImage: input.artistImage.trim().slice(0, MAX_ARTIST_IMAGE_CHARS),
    members: normalizeMembers(input.members),
  };
}

export function subscribeToUserArtists(
  userId: string,
  onData: (artists: Artist[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = getDb();
  // Query only by userId so Standard Firestore works without composite index setup.
  const q = query(collection(firestore, ARTISTS_COLLECTION), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Artist[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawMembers = Array.isArray(data.members) ? data.members : [];
        const members: ArtistMember[] = rawMembers
          .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
          .map((item) => ({
            name: String(item.name ?? ''),
            title: String(item.title ?? ''),
          }));

        return {
          id: docSnap.id,
          userId: String(data.userId ?? userId),
          artistName: String(data.artistName ?? data.artistname ?? 'Untitled Artist'),
          artistImage: String(data.artistImage ?? data.artistimage ?? ''),
          members,
          createdDate: data.createdDate ?? data.createddate ?? null,
          modifiedDate: data.modifiedDate ?? data.modifieddate ?? null,
        };
      });

      items.sort((a, b) => {
        const aTime = a.modifiedDate?.toMillis() ?? a.createdDate?.toMillis() ?? 0;
        const bTime = b.modifiedDate?.toMillis() ?? b.createdDate?.toMillis() ?? 0;
        return bTime - aTime;
      });

      onData(items);
    },
    (err) => {
      onError(err);
    }
  );
}

export async function createArtist(userId: string, input: ArtistInput): Promise<string> {
  const firestore = getDb();
  const normalized = normalizeArtistInput(input);
  if (!normalized.artistName) {
    throw new Error('Artist name is required.');
  }

  const docRef = await addDoc(collection(firestore, ARTISTS_COLLECTION), {
    userId,
    ...normalized,
    createdDate: serverTimestamp(),
    modifiedDate: serverTimestamp(),
  });

  return docRef.id;
}

export async function updateArtist(artistId: string, input: ArtistInput): Promise<void> {
  const firestore = getDb();
  const normalized = normalizeArtistInput(input);
  if (!normalized.artistName) {
    throw new Error('Artist name is required.');
  }

  await updateDoc(doc(firestore, ARTISTS_COLLECTION, artistId), {
    ...normalized,
    modifiedDate: serverTimestamp(),
  });
}

export async function deleteArtist(artistId: string): Promise<void> {
  const firestore = getDb();
  await deleteDoc(doc(firestore, ARTISTS_COLLECTION, artistId));
}
