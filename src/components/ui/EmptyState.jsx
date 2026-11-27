import { PackageOpen } from 'lucide-react';
import { cn } from '@/utils/cn';

export function EmptyState({ title, description, action, icon, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[10px] border border-dashed border-[var(--sp-border-strong)] bg-white px-6 py-12 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--sp-bg-secondary)] text-[var(--sp-text-secondary)]">
        {icon ?? <PackageOpen className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="text-[14px] font-semibold text-[var(--sp-text-primary)]">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-[13px] text-[var(--sp-text-secondary)]">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
