import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Database, KeyRound, Sparkles } from 'lucide-react';
import {
  getActiveFirebaseConfig,
  saveLocalFirebaseConfig,
  type FirebaseConfigValues,
} from '../lib/firebase';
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
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <div className="relative flex flex-1 items-center justify-center px-4 py-10">
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="mb-6 flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Connect Your Existing Firebase Project
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Add your Web App config to <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">.env.local</code>{' '}
              or paste your <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">firebaseConfig</code> snippet below to connect right away.
            </p>
          </div>
        </div>

        <div className="mb-6 rounded-xl border border-indigo-200/70 bg-indigo-50/70 p-4 text-xs text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
          <div className="flex items-center gap-2 font-semibold">
            <Database className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            Where to find this
          </div>
          <p className="mt-1 leading-relaxed">
            In Firebase Console → <strong>Project settings</strong> → <strong>Your apps</strong> (Web app) → copy the{' '}
            <code>firebaseConfig</code> object, or run <code>npx -y firebase-tools@latest apps:sdkconfig web</code> after{' '}
            <code>firebase login</code>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Quick Paste (optional — paste your <code>firebaseConfig</code> JS object or JSON)
            </label>
            <textarea
              rows={3}
              value={pasteSnippet}
              onChange={(e) => handleParseSnippet(e.target.value)}
              placeholder={`const firebaseConfig = {\n  apiKey: "...",\n  authDomain: "...",\n  projectId: "...",\n  appId: "..."\n};`}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                API Key *
              </label>
              <input
                type="text"
                value={form.apiKey}
                onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                placeholder="AIzaSy..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Auth Domain *
              </label>
              <input
                type="text"
                value={form.authDomain}
                onChange={(e) => setForm({ ...form, authDomain: e.target.value })}
                placeholder="your-project.firebaseapp.com"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Project ID *
              </label>
              <input
                type="text"
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                placeholder="your-project-id"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                App ID *
              </label>
              <input
                type="text"
                value={form.appId}
                onChange={(e) => setForm({ ...form, appId: e.target.value })}
                placeholder="1:123456:web:abcdef"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Storage Bucket (optional)
              </label>
              <input
                type="text"
                value={form.storageBucket}
                onChange={(e) => setForm({ ...form, storageBucket: e.target.value })}
                placeholder="your-project.firebasestorage.app"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Messaging Sender ID (optional)
              </label>
              <input
                type="text"
                value={form.messagingSenderId}
                onChange={(e) => setForm({ ...form, messagingSenderId: e.target.value })}
                placeholder="1234567890"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <KeyRound className="h-3.5 w-3.5" />
              <span>Saved locally in your browser (or use .env.local for builds).</span>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
            >
              <CheckCircle2 className="h-4 w-4" />
              Connect &amp; Launch App
            </button>
          </div>
        </form>
      </div>
      </div>

      <SiteFooter />
    </div>
  );
}
