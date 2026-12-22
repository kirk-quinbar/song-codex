import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Check, Search, X } from 'lucide-react';

export type M3ButtonVariant =
  | 'filled'
  | 'tonal'
  | 'outlined'
  | 'text'
  | 'error-outlined'
  | 'error-filled';

export type M3ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

interface M3ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: M3ButtonVariant;
  size?: M3ButtonSize;
}

const BUTTON_VARIANT_CLASSES: Record<M3ButtonVariant, string> = {
  filled:
    'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] hover:opacity-92 active:opacity-85',
  tonal:
    'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] hover:brightness-95 dark:hover:brightness-110',
  outlined:
    'border border-[var(--md-sys-color-outline)] bg-transparent text-[var(--md-sys-color-primary)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-primary)_8%,transparent)]',
  text:
    'bg-transparent text-[var(--md-sys-color-primary)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-primary)_8%,transparent)]',
  'error-outlined':
    'border border-[var(--md-sys-color-outline)] bg-transparent text-[var(--md-sys-color-error)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-error)_10%,transparent)]',
  'error-filled':
    'bg-[var(--md-sys-color-error)] text-[var(--md-sys-color-on-error)] hover:opacity-92',
};

const BUTTON_SIZE_CLASSES: Record<M3ButtonSize, string> = {
  xs: 'px-3 py-1 text-xs gap-1.5',
  sm: 'px-4 py-2 text-xs gap-1.5',
  md: 'px-5 py-2.5 text-sm gap-2',
  lg: 'px-6 py-3 text-sm gap-2',
};

export function m3ButtonClassName(
  variant: M3ButtonVariant = 'filled',
  size: M3ButtonSize = 'sm',
  extra = ''
): string {
  return `inline-flex items-center justify-center rounded-full font-medium tracking-wide transition disabled:pointer-events-none disabled:opacity-45 ${BUTTON_VARIANT_CLASSES[variant]} ${BUTTON_SIZE_CLASSES[size]} ${extra}`;
}

/** Material 3 pill-shaped action button following M3 Filled, Tonal, Outlined, and Text roles. */
export function M3Button({
  variant = 'filled',
  size = 'sm',
  type = 'button',
  className = '',
  children,
  ...props
}: M3ButtonProps) {
  return (
    <button
      type={type}
      className={m3ButtonClassName(variant, size, className)}
      {...props}
    >
      {children}
    </button>
  );
}

interface M3OutlinedFieldProps {
  label: ReactNode;
  htmlFor?: string;
  surfaceBgClass?: string;
  trailing?: ReactNode;
  supportingText?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Material 3 Outlined Text Field shell with notched floating label on the outline border. */
export function M3OutlinedField({
  label,
  htmlFor,
  surfaceBgClass = 'bg-[var(--md-sys-color-surface-container-low)]',
  trailing,
  supportingText,
  className = '',
  children,
}: M3OutlinedFieldProps) {
  return (
    <div className={className}>
      <div className="group relative rounded-xl border border-[var(--md-sys-color-outline)] transition-colors focus-within:border-[var(--md-sys-color-primary)] focus-within:ring-1 focus-within:ring-[var(--md-sys-color-primary)]">
        <label
          htmlFor={htmlFor}
          className={`pointer-events-none absolute -top-2.5 left-3 z-10 inline-flex items-center gap-1 px-1.5 text-[11px] font-medium tracking-wide text-[var(--md-sys-color-on-surface-variant)] transition-colors group-focus-within:text-[var(--md-sys-color-primary)] ${surfaceBgClass}`}
        >
          {label}
        </label>
        {trailing && (
          <div className="flex items-center justify-end gap-2 px-3.5 pt-2.5">{trailing}</div>
        )}
        {children}
      </div>
      {supportingText && (
        <div className="mt-1 flex items-center justify-end px-1 text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
          {supportingText}
        </div>
      )}
    </div>
  );
}

interface M3SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/** Material 3 pill-shaped Search Bar on surface-container-high. */
export function M3SearchBar({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel,
  className = '',
}: M3SearchBarProps) {
  return (
    <div
      className={`relative flex items-center rounded-full bg-[var(--md-sys-color-surface-container-high)] px-4 transition-shadow focus-within:ring-2 focus-within:ring-[var(--md-sys-color-primary)]/40 ${className}`}
    >
      <Search className="h-4 w-4 shrink-0 text-[var(--md-sys-color-on-surface-variant)]" />
      <input
        type="text"
        aria-label={ariaLabel || placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent px-3 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/70 outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="rounded-full p-1 text-[var(--md-sys-color-on-surface-variant)] transition hover:bg-[var(--md-sys-color-surface-container-highest)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export interface M3SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface M3SegmentedButtonProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: M3SegmentOption<T>[];
  ariaLabel: string;
  className?: string;
}

/** Material 3 Segmented Button pill group with active checkmark indicator. */
export function M3SegmentedButton<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
}: M3SegmentedButtonProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex w-full overflow-hidden rounded-full border border-[var(--md-sys-color-outline)] bg-transparent ${className}`}
    >
      {options.map((opt, idx) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(opt.value)}
            className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium transition ${
              idx > 0 ? 'border-l border-[var(--md-sys-color-outline)]' : ''
            } ${
              selected
                ? 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]'
                : 'text-[var(--md-sys-color-on-surface)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-on-surface)_8%,transparent)]'
            }`}
          >
            {selected ? <Check className="h-3.5 w-3.5 shrink-0" /> : opt.icon}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
