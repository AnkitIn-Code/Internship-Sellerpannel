import { Button } from '@/components/ui/Button';

export function BulkActionsToolbar({
  selectedCount,
  loading = false,
  onUpdateStatus,
  onClearSelection,
}) {
  if (selectedCount === 0) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Bulk actions"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[9px] border border-[var(--sp-accent)]/30 bg-[var(--sp-accent-soft)] px-4 py-2"
    >
      <div className="flex items-center gap-3">
        <span className="text-[13px] font-medium text-[var(--sp-text-primary)]">
          {selectedCount} {selectedCount === 1 ? 'product' : 'products'} selected
        </span>
        <button
          type="button"
          onClick={onClearSelection}
          disabled={loading}
          className="text-[12px] font-medium text-[var(--sp-accent-hover)] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] disabled:opacity-50"
        >
          Clear selection
        </button>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          loading={loading}
          onClick={() => onUpdateStatus('Active')}
        >
          Set Active
        </Button>
        <Button
          variant="secondary"
          size="sm"
          loading={loading}
          onClick={() => onUpdateStatus('Draft')}
        >
          Set Draft
        </Button>
      </div>
    </div>
  );
}
