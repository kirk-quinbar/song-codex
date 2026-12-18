interface BetaTagProps {
  tone?: 'surface' | 'glass';
}

export function BetaTag({ tone = 'surface' }: BetaTagProps) {
  const pillClasses =
    tone === 'glass'
      ? 'rounded-md bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200'
      : 'rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:bg-amber-400/20 dark:text-amber-300';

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
    ? 'rounded-xl border border-amber-300/35 bg-amber-400/15 p-3 text-left backdrop-blur-sm'
    : 'rounded-xl border border-amber-200/80 bg-amber-50/80 p-2.5 text-left dark:border-amber-900/60 dark:bg-amber-950/35';

  const headingClasses = isGlass
    ? 'text-xs font-semibold text-amber-100'
    : 'text-[11px] font-semibold text-amber-900 dark:text-amber-200';

  const bodyClasses = isGlass
    ? 'mt-1 text-xs leading-snug text-amber-100/90'
    : 'mt-1 text-[11px] leading-snug text-amber-800/90 dark:text-amber-200/80';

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
        className={`w-full transition hover:bg-amber-100/70 dark:hover:bg-amber-950/60 ${containerClasses} ${className}`}
      >
        {content}
      </button>
    );
  }

  return <div className={`${containerClasses} ${className}`}>{content}</div>;
}
