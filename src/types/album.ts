import type { Timestamp } from 'firebase/firestore';

export interface Album {
  id: string;
  userId: string;
  title: string;
  description: string;
  image: string;
  artistId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AlbumInput {
  title: string;
  description: string;
  image: string;
  artistId: string;
}
