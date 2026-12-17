import type { Timestamp } from 'firebase/firestore';

export interface Idea {
  id: string;
  userId: string;
  title: string;
  details: string;
  archived: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface IdeaInput {
  title: string;
  details: string;
}
