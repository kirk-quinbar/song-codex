import { Mail } from 'lucide-react';

interface SiteFooterProps {
  containerClassName?: string;
}

export function SiteFooter({ containerClassName = 'w-full px-5 sm:px-6' }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 shrink-0 border-t border-slate-200 bg-white/90 text-xs text-slate-500 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-400">
      <div
        className={`flex flex-col items-start justify-between gap-2.5 py-3 sm:flex-row sm:items-center ${containerClassName}`}
      >
        {/* Left-aligned Copyright */}
        <p className="text-slate-500 dark:text-slate-400">
          &copy; {year} SongCodex. All rights reserved.
        </p>

        {/* Right-aligned Follow Us & Support Email */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          <a
            href="https://www.facebook.com/profile.php?id=61597409865509"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow us on Facebook"
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
          >
            <span>Follow us</span>
            <svg
              className="h-4 w-4 shrink-0 fill-current text-[#1877F2] dark:text-sky-400"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          </a>

          <span className="hidden h-3.5 w-px bg-slate-200 sm:inline-block dark:bg-slate-800" />

          <a
            href="mailto:support@songcodex.app"
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
          >
            <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
            <span>support@songcodex.app</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
