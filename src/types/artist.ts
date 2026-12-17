import type { Timestamp } from 'firebase/firestore';

export interface ArtistMember {
  name: string;
  title: string;
}

export interface Artist {
  id: string;
  userId: string;
  artistName: string;
  artistImage: string;
  members: ArtistMember[];
  createdDate: Timestamp | null;
  modifiedDate: Timestamp | null;
}

export interface ArtistInput {
  artistName: string;
  artistImage: string;
  members: ArtistMember[];
}
