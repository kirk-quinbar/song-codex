import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Check, Mail, RotateCcw, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitContactMessage, type ContactCategory } from '../services/contactService';
import { M3Button, M3OutlinedField } from './m3/M3Controls';

const CATEGORY_OPTIONS: { value: ContactCategory; label: string }[] = [
  { value: 'general', label: 'General Question' },
  { value: 'feature', label: 'Feature Request' },
  { value: 'bug', label: 'Bug Report' },
  { value: 'account', label: 'Account & Sync' },
];

export function ContactView() {
  const { user } = useAuth();

  const [name, setName] = useState(user?.displayName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [category, setCategory] = useState<ContactCategory>('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  useEffect(() => {
    if (!user) return;
    setName((prev) => prev || user.displayName || '');
    setEmail((prev) => prev || user.email || '');
  }, [user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFeedback(null);
    setSubmitting(true);

    try {
      await submitContactMessage(user.uid, {
        name,
        email,
        category,
        subject,
        message,
      });
      setSent(true);
      setFeedback({
        type: 'success',
        message: 'Message received! Thank you for reaching out to the SongCodex team.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to send message.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setName('');
    setEmail('');
    setCategory('general');
    setSubject('');
    setMessage('');
    setFeedback(null);
    setSent(false);
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[var(--md-sys-color-surface)]">
      <header className="border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] px-6 py-4">
        <h1 className="text-xl font-bold tracking-tight text-[var(--md-sys-color-on-surface)]">
          Contact Us
        </h1>
        <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
          Questions, feedback, or feature ideas for SongCodex? Send us a message anytime.
        </p>
      </header>

      <div className="mx-auto w-full max-w-3xl space-y-6 p-6">
        <section className="rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--md-sys-color-on-surface)]">
                Send a Message
              </h2>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Submissions are saved directly to your workspace support log in Cloud Firestore.
              </p>
            </div>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <M3OutlinedField label="Your Name" htmlFor="contact-name">
                <input
                  id="contact-name"
                  type="text"
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                />
              </M3OutlinedField>

              <M3OutlinedField label="Email Address *" htmlFor="contact-email">
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={200}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                />
              </M3OutlinedField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <M3OutlinedField label="Topic" htmlFor="contact-category">
                <select
                  id="contact-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ContactCategory)}
                  className="w-full rounded-xl bg-[var(--md-sys-color-surface-container-low)] px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </M3OutlinedField>

              <M3OutlinedField label="Subject *" htmlFor="contact-subject">
                <input
                  id="contact-subject"
                  type="text"
                  required
                  maxLength={200}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
                />
              </M3OutlinedField>
            </div>

            <M3OutlinedField
              label="Message *"
              htmlFor="contact-message"
              supportingText={`${message.length.toLocaleString()} / 5,000 chars`}
            >
              <textarea
                id="contact-message"
                required
                rows={5}
                maxLength={5000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details about your question, idea, or issue..."
                className="w-full resize-y bg-transparent p-3.5 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
              />
            </M3OutlinedField>

            {feedback && (
              <div
                className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-medium ${
                  feedback.type === 'success'
                    ? 'bg-[var(--md-sys-color-success-container)] text-[var(--md-sys-color-on-success-container)]'
                    : 'bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]'
                }`}
              >
                {feedback.type === 'success' ? (
                  <Check className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {sent && (
                <M3Button variant="outlined" size="md" onClick={handleReset}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </M3Button>
              )}
              <M3Button type="submit" variant="filled" size="md" disabled={submitting}>
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Sending...' : 'Send Message'}
              </M3Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
