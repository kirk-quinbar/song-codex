import { useState } from 'react';
import { AlertCircle, Check, Copy, ExternalLink, RefreshCw } from 'lucide-react';
import firestoreRulesRaw from '../../firestore.rules?raw';
import { getActiveFirebaseConfig } from '../lib/firebase';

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
    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Firestore Permissions Needed
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-white dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-slate-800"
        >
          <RefreshCw className="h-3 w-3" />
          Retry
        </button>
      </div>
      <p className="mt-1.5 leading-relaxed">{error}</p>
      {isPermissionError && (
        <div className="mt-2.5 space-y-2 border-t border-rose-200/70 pt-2.5 dark:border-rose-800/60">
          <p className="leading-relaxed text-rose-700 dark:text-rose-300">
            Your Firebase project&apos;s Firestore Security Rules haven&apos;t allowed the{' '}
            <code className="rounded bg-rose-100 px-1 py-0.5 dark:bg-rose-900/60">
              {collectionName}
            </code>{' '}
            collection yet. Publish{' '}
            <code className="rounded bg-rose-100 px-1 py-0.5 dark:bg-rose-900/60">
              firestore.rules
            </code>{' '}
            in Firebase Console or via CLI.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCopyRules()}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-500"
            >
              {copiedRules ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedRules ? 'Copied firestore.rules' : 'Copy firestore.rules'}
            </button>
            {projectId && (
              <a
                href={`https://console.firebase.google.com/project/${encodeURIComponent(projectId)}/firestore/rules`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100/50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300"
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
