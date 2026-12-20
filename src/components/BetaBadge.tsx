interface BetaTagProps {
  tone?: 'surface' | 'glass';
}

export function BetaTag({ tone = 'surface' }: BetaTagProps) {
  const pillClasses =
    tone === 'glass'
      ? 'rounded-full border border-white/25 bg-white/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white'
      : 'rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-high)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]';

  return <span className={pillClasses}>Beta</span>;
}

interface BetaBadgeProps {
  tone?: 'surface' | 'glass';
  onClick?: () => void;
  className?: string;
}

export function BetaBadge({ tone = 'surface', onClick, className = '' }: BetaBadgeProps) {
  const isGlass = tone === 'glass';

  const containerClasses = isGlass
    ? 'rounded-2xl border border-white/25 bg-white/10 p-3 text-left backdrop-blur-sm'
    : 'rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-high)] p-3 text-left';

  const headingClasses = isGlass
    ? 'text-xs font-medium text-white'
    : 'text-[11px] font-medium text-[var(--md-sys-color-on-surface)]';

  const bodyClasses = isGlass
    ? 'mt-1 text-xs leading-snug text-white/85'
    : 'mt-1 text-[11px] leading-snug text-[var(--md-sys-color-on-surface-variant)]';

  const content = (
    <>
      <div className="flex items-center gap-2">
        <BetaTag tone={tone} />
        <span className={headingClasses}>Early Preview</span>
      </div>
      <p className={bodyClasses}>This site is in beta. Contact us with suggestions!</p>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`w-full transition hover:brightness-95 dark:hover:brightness-110 ${containerClasses} ${className}`}
      >
        {content}
      </button>
    );
  }

  return <div className={`${containerClasses} ${className}`}>{content}</div>;
}
