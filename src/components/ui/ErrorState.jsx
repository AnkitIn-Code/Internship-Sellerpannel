import { AlertCircle } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/utils/cn';

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  action,
  className,
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-6 py-10 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#FEE2E2] text-[#B91C1C]">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-[14px] font-semibold text-[var(--sp-text-primary)]">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-[13px] text-[var(--sp-text-secondary)]">
        {message}
      </p>
      {onRetry || action ? (
        <div className="mt-4 flex items-center gap-2">
          {onRetry ? (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}
