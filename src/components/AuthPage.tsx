import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  Mail,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatFirebaseAuthError } from '../utils/authErrors';
import { BetaBadge, BetaTag } from './BetaBadge';
import { M3Button, M3OutlinedField } from './m3/M3Controls';
import { SiteFooter } from './SiteFooter';
import { SongCodexIcon } from './SongCodexIcon';
import { ThemeToggle } from './ThemeToggle';

type AuthMode = 'signin' | 'signup' | 'reset';

interface AuthPageProps {
  onBackToLanding?: () => void;
}

export function AuthPage({ onBackToLanding }: AuthPageProps) {
  const { signInWithEmail, signUpWithEmail, signInWithGoogle, resetPassword } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError('');
    setInfo('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else if (mode === 'signup') {
        await signUpWithEmail(email, password, displayName);
      } else {
        await resetPassword(email);
        setInfo('Password reset email sent. Check your inbox for instructions.');
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const leftBrand = (
    <>
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 text-white backdrop-blur-sm">
        <SongCodexIcon className="h-7 w-7" />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-lg font-bold tracking-tight">SongCodex</span>
        <BetaTag tone="glass" />
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)]">
      <div className="relative flex flex-1">
        <div className="absolute right-5 top-5 z-10 flex items-center gap-2.5">
          {onBackToLanding && (
            <M3Button variant="outlined" size="sm" onClick={onBackToLanding}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </M3Button>
          )}
          <ThemeToggle />
        </div>

        {/* Left Material 3 Primary Container Showcase Panel */}
        <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#381E72] via-[#4F378B] to-[#1D1B20] p-12 text-white lg:flex">
          <div className="relative space-y-4">
            {onBackToLanding ? (
              <button
                type="button"
                onClick={onBackToLanding}
                className="group flex items-center gap-3 text-left transition hover:opacity-90"
              >
                {leftBrand}
              </button>
            ) : (
              <div className="flex items-center gap-3">{leftBrand}</div>
            )}

            <BetaBadge tone="glass" className="max-w-xs" />
          </div>

          <div className="relative max-w-md space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#EADDFF]" />
              Songwriting Studio
            </div>
            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              Capture, refine, and organize your songwriting.
            </h1>
            <p className="text-base leading-relaxed text-[#EADDFF]/90">
              Keep track of ideas, songs, artists, and albums in one workspace with secure real-time
              cloud sync.
            </p>
          </div>

          <div className="relative text-xs text-[#EADDFF]/75">
            Secured with Firebase Authentication &amp; Cloud Firestore
          </div>
        </div>

        {/* Right Material 3 Auth Surface Card */}
        <div className="flex w-full items-center justify-center px-4 py-12 lg:w-1/2">
          <div className="w-full max-w-md rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-7 sm:p-9">
            <div className="mb-6 flex items-center gap-2.5 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]">
                <SongCodexIcon className="h-6 w-6" />
              </div>
              <span className="text-base font-bold text-[var(--md-sys-color-on-surface)]">
                SongCodex
              </span>
              <BetaTag />
            </div>

            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
                {mode === 'signin'
                  ? 'Welcome back'
                  : mode === 'signup'
                    ? 'Create your account'
                    : 'Reset your password'}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--md-sys-color-on-surface-variant)]">
                {mode === 'signin'
                  ? 'Sign in to access and edit your Ideas.'
                  : mode === 'signup'
                    ? 'Start organizing your ideas in Firestore.'
                    : 'Enter your email and we will send a reset link.'}
              </p>
            </div>

            {mode !== 'reset' && (
              <>
                <M3Button
                  variant="outlined"
                  size="md"
                  disabled={submitting}
                  onClick={handleGoogleSignIn}
                  className="w-full !text-[var(--md-sys-color-on-surface)]"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.91 6.72-4.91Z"
                    />
                  </svg>
                  Continue with Google
                </M3Button>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[var(--md-sys-color-outline-variant)]" />
                  <span className="text-xs font-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                    or with email
                  </span>
                  <div className="h-px flex-1 bg-[var(--md-sys-color-outline-variant)]" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <M3OutlinedField label="Full Name" htmlFor="auth-name">
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--md-sys-color-on-surface-variant)]" />
                    <input
                      id="auth-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full bg-transparent py-2.5 pl-10 pr-3.5 text-sm text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                    />
                  </div>
                </M3OutlinedField>
              )}

              <M3OutlinedField label="Email Address" htmlFor="auth-email">
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--md-sys-color-on-surface-variant)]" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-transparent py-2.5 pl-10 pr-3.5 text-sm text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                  />
                </div>
              </M3OutlinedField>

              {mode !== 'reset' && (
                <div className="space-y-1.5">
                  <M3OutlinedField label="Password" htmlFor="auth-password">
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--md-sys-color-on-surface-variant)]" />
                      <input
                        id="auth-password"
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-transparent py-2.5 pl-10 pr-3.5 text-sm text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                      />
                    </div>
                  </M3OutlinedField>
                  {mode === 'signin' && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-xs font-medium text-[var(--md-sys-color-primary)] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--md-sys-color-error-container)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--md-sys-color-on-error-container)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {info && (
                <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--md-sys-color-success-container)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--md-sys-color-on-success-container)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{info}</span>
                </div>
              )}

              <M3Button
                type="submit"
                variant="filled"
                size="md"
                disabled={submitting}
                className="w-full"
              >
                <span>
                  {submitting
                    ? 'Please wait...'
                    : mode === 'signin'
                      ? 'Sign In'
                      : mode === 'signup'
                        ? 'Create Account'
                        : 'Send Reset Link'}
                </span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </M3Button>
            </form>

            <div className="mt-6 text-center text-sm text-[var(--md-sys-color-on-surface-variant)]">
              {mode === 'signin' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="font-medium text-[var(--md-sys-color-primary)] hover:underline"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="font-medium text-[var(--md-sys-color-primary)] hover:underline"
                  >
                    Back to sign in
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
