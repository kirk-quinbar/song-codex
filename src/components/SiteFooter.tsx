import { Mail } from 'lucide-react';

interface SiteFooterProps {
  containerClassName?: string;
}

export function SiteFooter({ containerClassName = 'w-full px-5 sm:px-6' }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 shrink-0 border-t border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] text-xs text-[var(--md-sys-color-on-surface-variant)]">
      <div
        className={`flex flex-col items-start justify-between gap-2.5 py-2.5 sm:flex-row sm:items-center ${containerClassName}`}
      >
        {/* Left-aligned Copyright */}
        <p>&copy; {year} SongCodex. All rights reserved.</p>

        {/* Right-aligned Follow Us & Support Email */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          <a
            href="https://www.facebook.com/songcodex"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow us on Facebook"
            className="inline-flex items-center gap-1.5 font-medium text-[var(--md-sys-color-on-surface-variant)] transition hover:text-[var(--md-sys-color-primary)]"
          >
            <span>Follow us</span>
            <svg
              className="h-4 w-4 shrink-0 fill-current text-[#1877F2] dark:text-[var(--md-sys-color-primary)]"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          </a>

          <span className="hidden h-3.5 w-px bg-[var(--md-sys-color-outline-variant)] sm:inline-block" />

          <a
            href="mailto:support@songcodex.app"
            className="inline-flex items-center gap-1.5 font-medium text-[var(--md-sys-color-on-surface-variant)] transition hover:text-[var(--md-sys-color-primary)]"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span>support@songcodex.app</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
