import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

const SIZE_MAP = {
  sm: 'h-3.5 w-3.5',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};

export function LoadingSpinner({
  label = 'Loading...',
  className,
  size = 'md',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'inline-flex items-center gap-2 text-[var(--sp-text-secondary)]',
        className,
      )}
    >
      <Loader2
        className={cn('animate-spin text-[var(--sp-accent)]', SIZE_MAP[size])}
        aria-hidden="true"
      />
      <span className="text-[13px]">{label}</span>
    </div>
  );
}
