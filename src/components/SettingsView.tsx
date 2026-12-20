import { useState, type FormEvent } from 'react';
import { Check, Moon, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { M3Button, M3OutlinedField } from './m3/M3Controls';

export function SettingsView() {
  const { user, updateUserDisplayName, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');
    try {
      await updateUserDisplayName(displayName);
      setSavedMsg('Profile name updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[var(--md-sys-color-surface)]">
      <header className="border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-6 py-4">
        <h1 className="text-xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
          Settings
        </h1>
        <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
          Manage your appearance theme and account profile.
        </p>
      </header>

      <div className="mx-auto w-full max-w-3xl space-y-6 p-6">
        {/* Appearance */}
        <section className="rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-6">
          <h2 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">Appearance</h2>
          <p className="mt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
            Choose between Light and Dark mode across the entire workspace.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
                theme === 'light'
                  ? 'border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]'
                  : 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Sun className="h-5 w-5 text-amber-500" />
                <div>
                  <div className="text-sm font-medium">Light Mode</div>
                  <div className="text-xs opacity-75">Crisp daylight canvas</div>
                </div>
              </div>
              {theme === 'light' && <Check className="h-4 w-4 shrink-0" />}
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
                theme === 'dark'
                  ? 'border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]'
                  : 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Moon className="h-5 w-5 text-[var(--md-sys-color-primary)]" />
                <div>
                  <div className="text-sm font-medium">Dark Mode</div>
                  <div className="text-xs opacity-75">Low-glare studio</div>
                </div>
              </div>
              {theme === 'dark' && <Check className="h-4 w-4 shrink-0" />}
            </button>
          </div>
        </section>

        {/* Account Profile */}
        <section className="rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]">
              <User className="h-4.5 w-4.5" />
            </div>
            <h2 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
              Account Profile
            </h2>
          </div>

          <form onSubmit={(e) => void handleSaveProfile(e)} className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <M3OutlinedField label="Display Name" htmlFor="settings-display-name">
                <input
                  id="settings-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                />
              </M3OutlinedField>

              <M3OutlinedField label="Email Address" htmlFor="settings-email">
                <input
                  id="settings-email"
                  type="text"
                  disabled
                  value={user?.email ?? ''}
                  className="w-full cursor-not-allowed bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface-variant)] opacity-75 outline-none"
                />
              </M3OutlinedField>
            </div>

            {savedMsg && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--md-sys-color-success)]">
                <Check className="h-3.5 w-3.5" />
                {savedMsg}
              </p>
            )}
            {errorMsg && (
              <p className="text-xs font-medium text-[var(--md-sys-color-error)]">{errorMsg}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <M3Button type="submit" variant="filled" size="sm" disabled={saving}>
                {saving ? 'Saving...' : 'Update Profile'}
              </M3Button>
              <M3Button variant="error-outlined" size="sm" onClick={() => void logout()}>
                Sign Out
              </M3Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
