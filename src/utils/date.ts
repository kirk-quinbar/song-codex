import type { Timestamp } from 'firebase/firestore';

export function formatTimestamp(ts: Timestamp | null | undefined): string {
  if (!ts) return 'Just now';
  try {
    return ts.toDate().toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Recently';
  }
}
