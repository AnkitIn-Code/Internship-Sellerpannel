import { cn } from '@/utils/cn';

const VARIANT_CLASSES = {
  neutral:
    'bg-[var(--sp-status-draft-bg)] text-[var(--sp-status-draft-fg)]',
  success:
    'bg-[var(--sp-status-published-bg)] text-[var(--sp-status-published-fg)]',
  warning:
    'bg-[var(--sp-status-low-bg)] text-[var(--sp-status-low-fg)]',
  danger:
    'bg-[var(--sp-status-out-bg)] text-[var(--sp-status-out-fg)]',
  info:
    'bg-[var(--sp-accent-soft)] text-[var(--sp-accent-hover)]',
};

const DOT_CLASSES = {
  neutral: 'bg-[var(--sp-status-draft-dot)]',
  success: 'bg-[var(--sp-status-published-dot)]',
  warning: 'bg-[var(--sp-status-low-dot)]',
  danger: 'bg-[var(--sp-status-out-dot)]',
  info: 'bg-[var(--sp-accent)]',
};

export function Badge({
  variant = 'neutral',
  dot = false,
  className,
  children,
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[6px] px-2 py-0.5 text-[12px] font-medium whitespace-nowrap',
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      {dot ? (
        <span
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full', DOT_CLASSES[variant])}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}
