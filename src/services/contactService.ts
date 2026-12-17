import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export type ContactCategory = 'general' | 'bug' | 'feature' | 'account';

export interface ContactMessageInput {
  name: string;
  email: string;
  category: ContactCategory;
  subject: string;
  message: string;
}

const CONTACT_COLLECTION = 'contactMessages';

function getDb() {
  if (!db) {
    throw new Error('Firestore is not configured. Add your Firebase credentials first.');
  }
  return db;
}

export async function submitContactMessage(
  userId: string,
  input: ContactMessageInput
): Promise<string> {
  const firestore = getDb();
  const name = input.name.trim().slice(0, 120);
  const email = input.email.trim().slice(0, 200);
  const subject = input.subject.trim().slice(0, 200);
  const message = input.message.trim().slice(0, 5000);

  if (!email) throw new Error('Email address is required.');
  if (!subject) throw new Error('Please enter a subject.');
  if (!message) throw new Error('Please enter a message.');

  const docRef = await addDoc(collection(firestore, CONTACT_COLLECTION), {
    userId,
    name,
    email,
    category: input.category,
    subject,
    message,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}
