import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Database, KeyRound, Sparkles } from 'lucide-react';
import {
  getActiveFirebaseConfig,
  saveLocalFirebaseConfig,
  type FirebaseConfigValues,
} from '../lib/firebase';
import { M3Button, M3OutlinedField } from './m3/M3Controls';
import { SiteFooter } from './SiteFooter';
import { ThemeToggle } from './ThemeToggle';

function tryParseConfigSnippet(raw: string): Partial<FirebaseConfigValues> | null {
  const keys: (keyof FirebaseConfigValues)[] = [
    'apiKey',
    'authDomain',
    'projectId',
    'storageBucket',
    'messagingSenderId',
    'appId',
  ];

  const extracted: Partial<FirebaseConfigValues> = {};
  let foundAny = false;

  for (const key of keys) {
    const regex = new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`);
    const match = raw.match(regex);
    if (match?.[1]) {
      extracted[key] = match[1].trim();
      foundAny = true;
    }
  }

  return foundAny ? extracted : null;
}

export function FirebaseSetupCard() {
  const existing = getActiveFirebaseConfig();
  const [form, setForm] = useState<FirebaseConfigValues>(existing);
  const [pasteSnippet, setPasteSnippet] = useState('');
  const [error, setError] = useState('');

  const handleParseSnippet = (value: string) => {
    setPasteSnippet(value);
    const parsed = tryParseConfigSnippet(value);
    if (parsed) {
      setForm((prev) => ({
        ...prev,
        ...parsed,
      }));
      setError('');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.apiKey || !form.authDomain || !form.projectId || !form.appId) {
      setError('Please fill in apiKey, authDomain, projectId, and appId.');
      return;
    }
    saveLocalFirebaseConfig(form);
    window.location.reload();
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)]">
      <div className="relative flex flex-1 items-center justify-center px-4 py-10">
        <div className="absolute right-5 top-5">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-2xl rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-6 sm:p-8">
          <div className="mb-6 flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
                Connect Your Existing Firebase Project
              </h1>
              <p className="mt-1 text-sm text-[var(--md-sys-color-on-surface-variant)]">
                Add your Web App config to{' '}
                <code className="rounded bg-[var(--md-sys-color-surface-container-high)] px-1.5 py-0.5 text-xs">
                  .env.local
                </code>{' '}
                or paste your{' '}
                <code className="rounded bg-[var(--md-sys-color-surface-container-high)] px-1.5 py-0.5 text-xs">
                  firebaseConfig
                </code>{' '}
                snippet below to connect right away.
              </p>
            </div>
          </div>

          <div className="mb-6 rounded-2xl bg-[var(--md-sys-color-secondary-container)] p-4 text-xs text-[var(--md-sys-color-on-secondary-container)]">
            <div className="flex items-center gap-2 font-bold">
              <Database className="h-4 w-4" />
              Where to find this
            </div>
            <p className="mt-1 leading-relaxed opacity-90">
              In Firebase Console → <strong>Project settings</strong> → <strong>Your apps</strong>{' '}
              (Web app) → copy the <code>firebaseConfig</code> object, or run{' '}
              <code>npx -y firebase-tools@latest apps:sdkconfig web</code> after{' '}
              <code>firebase login</code>.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <M3OutlinedField
              label="Quick Paste (optional — paste firebaseConfig JS object or JSON)"
              htmlFor="firebase-quick-paste"
            >
              <textarea
                id="firebase-quick-paste"
                rows={3}
                value={pasteSnippet}
                onChange={(e) => handleParseSnippet(e.target.value)}
                placeholder={`const firebaseConfig = {\n  apiKey: "...",\n  authDomain: "...",\n  projectId: "...",\n  appId: "..."\n};`}
                className="w-full bg-transparent px-3.5 py-2.5 font-mono text-xs text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
              />
            </M3OutlinedField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <M3OutlinedField label="API Key *" htmlFor="fb-api-key">
                <input
                  id="fb-api-key"
                  type="text"
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  placeholder="AIzaSy..."
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                />
              </M3OutlinedField>
              <M3OutlinedField label="Auth Domain *" htmlFor="fb-auth-domain">
                <input
                  id="fb-auth-domain"
                  type="text"
                  value={form.authDomain}
                  onChange={(e) => setForm({ ...form, authDomain: e.target.value })}
                  placeholder="your-project.firebaseapp.com"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                />
              </M3OutlinedField>
              <M3OutlinedField label="Project ID *" htmlFor="fb-project-id">
                <input
                  id="fb-project-id"
                  type="text"
                  value={form.projectId}
                  onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                  placeholder="your-project-id"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                />
              </M3OutlinedField>
              <M3OutlinedField label="App ID *" htmlFor="fb-app-id">
                <input
                  id="fb-app-id"
                  type="text"
                  value={form.appId}
                  onChange={(e) => setForm({ ...form, appId: e.target.value })}
                  placeholder="1:123456:web:abcdef"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                />
              </M3OutlinedField>
              <M3OutlinedField label="Storage Bucket (optional)" htmlFor="fb-storage">
                <input
                  id="fb-storage"
                  type="text"
                  value={form.storageBucket}
                  onChange={(e) => setForm({ ...form, storageBucket: e.target.value })}
                  placeholder="your-project.firebasestorage.app"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                />
              </M3OutlinedField>
              <M3OutlinedField label="Messaging Sender ID (optional)" htmlFor="fb-sender">
                <input
                  id="fb-sender"
                  type="text"
                  value={form.messagingSenderId}
                  onChange={(e) => setForm({ ...form, messagingSenderId: e.target.value })}
                  placeholder="1234567890"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                />
              </M3OutlinedField>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-2xl bg-[var(--md-sys-color-error-container)] px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-error-container)]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-1.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                <KeyRound className="h-3.5 w-3.5" />
                <span>Saved locally in your browser (or use .env.local for builds).</span>
              </div>
              <M3Button type="submit" variant="filled" size="md">
                <CheckCircle2 className="h-4 w-4" />
                Connect &amp; Launch App
              </M3Button>
            </div>
          </form>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
