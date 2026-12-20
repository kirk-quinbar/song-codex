import { useState } from 'react';
import { AlertCircle, Check, Copy, ExternalLink, RefreshCw } from 'lucide-react';
import firestoreRulesRaw from '../../firestore.rules?raw';
import { getActiveFirebaseConfig } from '../lib/firebase';
import { M3Button } from './m3/M3Controls';

interface FirestoreErrorCardProps {
  error: string;
  collectionName: string;
  onRetry: () => void;
}

export function FirestoreErrorCard({ error, collectionName, onRetry }: FirestoreErrorCardProps) {
  const projectId = getActiveFirebaseConfig().projectId;
  const isPermissionError = /permission|insufficient/i.test(error);
  const [copiedRules, setCopiedRules] = useState(false);

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(firestoreRulesRaw);
      setCopiedRules(true);
      window.setTimeout(() => setCopiedRules(false), 2500);
    } catch {
      // Clipboard may be blocked
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--md-sys-color-error)]/40 bg-[var(--md-sys-color-error-container)] p-4 text-xs text-[var(--md-sys-color-on-error-container)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-medium">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Firestore Permissions Needed
        </div>
        <M3Button variant="outlined" size="xs" onClick={onRetry}>
          <RefreshCw className="h-3 w-3" />
          Retry
        </M3Button>
      </div>
      <p className="mt-1.5 leading-relaxed opacity-90">{error}</p>
      {isPermissionError && (
        <div className="mt-3 space-y-2.5 border-t border-[var(--md-sys-color-on-error-container)]/15 pt-2.5">
          <p className="leading-relaxed">
            Your Firebase project&apos;s Firestore Security Rules haven&apos;t allowed the{' '}
            <code className="rounded bg-black/10 px-1 py-0.5 dark:bg-white/10">
              {collectionName}
            </code>{' '}
            collection yet. Publish{' '}
            <code className="rounded bg-black/10 px-1 py-0.5 dark:bg-white/10">
              firestore.rules
            </code>{' '}
            in Firebase Console or via CLI.
          </p>
          <div className="flex flex-wrap gap-2">
            <M3Button variant="error-filled" size="xs" onClick={() => void handleCopyRules()}>
              {copiedRules ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedRules ? 'Copied firestore.rules' : 'Copy firestore.rules'}
            </M3Button>
            {projectId && (
              <a
                href={`https://console.firebase.google.com/project/${encodeURIComponent(projectId)}/firestore/rules`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--md-sys-color-on-error-container)]/30 px-3 py-1 text-[11px] font-medium transition hover:bg-black/5 dark:hover:bg-white/10"
              >
                Open Firebase Rules
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
