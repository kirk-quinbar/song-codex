import { Check, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ThemeToggleProps {
  variant?: 'icon' | 'pill';
  className?: string;
}

export function ThemeToggle({ variant = 'icon', className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        className={`flex w-full items-center justify-between rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] px-3.5 py-2 text-sm font-medium text-[var(--md-sys-color-on-surface)] transition hover:bg-[var(--md-sys-color-surface-container-high)] ${className}`}
      >
        <span className="flex items-center gap-2.5">
          {isDark ? (
            <Moon className="h-4 w-4 text-[var(--md-sys-color-primary)]" />
          ) : (
            <Sun className="h-4 w-4 text-[var(--md-sys-color-warning)]" />
          )}
          <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
        </span>
        {/* Material 3 Switch */}
        <span
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 transition-colors ${
            isDark
              ? 'border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary)]'
              : 'border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container-highest)]'
          }`}
        >
          <span
            className={`inline-flex items-center justify-center rounded-full transition-all ${
              isDark
                ? 'h-5 w-5 translate-x-5.5 bg-[var(--md-sys-color-on-primary)] text-[var(--md-sys-color-primary)]'
                : 'h-4 w-4 translate-x-1 bg-[var(--md-sys-color-outline)] text-transparent'
            }`}
          >
            {isDark && <Check className="h-3 w-3 stroke-[2.75]" />}
          </span>
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-on-surface-variant)] transition hover:bg-[var(--md-sys-color-surface-container-high)] ${className}`}
    >
      {isDark ? (
        <Sun className="h-4.5 w-4.5 text-[var(--md-sys-color-primary)]" />
      ) : (
        <Moon className="h-4.5 w-4.5 text-[var(--md-sys-color-on-surface-variant)]" />
      )}
    </button>
  );
}
