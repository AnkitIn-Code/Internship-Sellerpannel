import { cn } from '@/utils/cn';

export function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-[6px] bg-[var(--sp-border)]/70',
        className,
      )}
    />
  );
}
