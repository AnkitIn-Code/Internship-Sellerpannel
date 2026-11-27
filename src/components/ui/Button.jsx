import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-[var(--sp-accent)] text-white border-transparent hover:bg-[var(--sp-accent-hover)] focus-visible:ring-[var(--sp-accent)] disabled:opacity-55',
  secondary:
    'bg-white text-[var(--sp-text-primary)] border-[var(--sp-border-strong)] hover:bg-[var(--sp-bg-hover)] focus-visible:ring-[var(--sp-accent)] disabled:text-[var(--sp-text-muted)]',
  danger:
    'bg-[#DC2626] text-white border-transparent hover:bg-[#B91C1C] focus-visible:ring-[#DC2626] disabled:opacity-55',
  ghost:
    'bg-transparent text-[var(--sp-text-secondary)] border-transparent hover:bg-[var(--sp-bg-hover)] hover:text-[var(--sp-text-primary)] focus-visible:ring-[var(--sp-accent)] disabled:text-[var(--sp-text-muted)]',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-2.5 text-[12px] gap-1.5',
  md: 'h-9 px-3.5 text-[13px] gap-2',
  lg: 'h-10 px-4 text-[14px] gap-2',
};

export const Button = forwardRef(function Button(
  {
    className,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled,
    type = 'button',
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-[7px] border font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : null}
      {children}
    </button>
  );
});
