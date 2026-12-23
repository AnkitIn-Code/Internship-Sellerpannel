import { cn } from '@/utils/cn';

const TONE_ICON_STYLES = {
  neutral: 'bg-[var(--sp-bg-secondary)] text-[var(--sp-text-primary)]',
  success: 'bg-[var(--sp-status-published-bg)] text-[var(--sp-status-published-fg)]',
  warning: 'bg-[var(--sp-status-low-bg)] text-[var(--sp-status-low-fg)]',
  danger: 'bg-[var(--sp-status-out-bg)] text-[var(--sp-status-out-fg)]',
};

export function DashboardSummaryCard({
  title,
  value,
  description,
  icon,
  tone = 'neutral',
}) {
  const Icon = icon;
  return (
    <div className={cn('rounded-[10px] border border-[var(--sp-border)] bg-white p-2', description ? 'h-[122px]' : 'h-[102px]')}>
      <div className="h-full rounded-[7px] bg-[var(--sp-bg-secondary)] px-3 py-2">
        <div className="flex min-h-6 items-center justify-between gap-2">
          <p className="text-[12px] font-medium text-[var(--sp-text-secondary)]">
            {title}
          </p>
          <div
            className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px]',
              TONE_ICON_STYLES[tone],
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-1 text-[28px] leading-tight font-semibold tracking-tight text-[var(--sp-text-primary)] tabular-nums">
          {value.toLocaleString()}
        </p>
        {description ? (
          <p className="mt-1 text-[12px] text-[var(--sp-text-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
