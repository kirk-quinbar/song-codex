import type { Timestamp } from 'firebase/firestore';

export interface Song {
  id: string;
  userId: string;
  title: string;
  description: string;
  image: string;
  lyrics: string;
  styles: string;
  artistId: string;
  albumId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SongInput {
  title: string;
  description: string;
  image: string;
  lyrics: string;
  styles: string;
  artistId: string;
  albumId: string;
}
