import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import { PAGE_SIZE_OPTIONS } from '@/features/products/types/product';

function getVisiblePages(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) {
    pages.push('ellipsis');
  }
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) {
    pages.push('ellipsis');
  }
  pages.push(total);
  return pages;
}

export function Pagination({
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
  disabled = false,
  itemLabel = 'products',
}) {
  const startItem = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  const visiblePages = getVisiblePages(page, Math.max(1, totalPages));

  return (
    <div className="flex flex-col gap-3 border-t border-[var(--sp-border)] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-4 text-[12px] text-[var(--sp-text-secondary)]">
        <span>
          Showing{' '}
          <span className="font-medium text-[var(--sp-text-primary)] tabular-nums">
            {startItem.toLocaleString()}
          </span>
          –
          <span className="font-medium text-[var(--sp-text-primary)] tabular-nums">
            {endItem.toLocaleString()}
          </span>{' '}
          of{' '}
          <span className="font-medium text-[var(--sp-text-primary)] tabular-nums">
            {totalItems.toLocaleString()}
          </span>{' '}
          {itemLabel}
        </span>
        <label className="inline-flex items-center gap-2">
          <span>Rows per page</span>
          <select
            aria-label="Rows per page"
            value={pageSize}
            disabled={disabled}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            className="h-8 rounded-[6px] border border-[var(--sp-border-strong)] bg-white px-2 text-[12px] text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      <nav
        aria-label="Pagination"
        className="flex flex-wrap items-center gap-1 self-start sm:self-auto"
      >
        <Button
          variant="secondary"
          size="sm"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </Button>

        {visiblePages.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-[12px] text-[var(--sp-text-muted)]"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <Button
              key={entry}
              variant={entry === page ? 'primary' : 'ghost'}
              size="sm"
              disabled={disabled}
              onClick={() => onPageChange(entry)}
              aria-label={`Page ${entry}`}
              aria-current={entry === page ? 'page' : undefined}
              className="min-w-8 px-2 tabular-nums"
            >
              {entry}
            </Button>
          ),
        )}

        <Button
          variant="secondary"
          size="sm"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </nav>
    </div>
  );
}
