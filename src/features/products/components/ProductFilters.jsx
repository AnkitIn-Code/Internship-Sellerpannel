import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { PRODUCT_CATEGORIES } from '@/features/products/types/product';
import { cn } from '@/utils/cn';

const CATEGORY_OPTIONS = PRODUCT_CATEGORIES.map((c) => ({
  label: c,
  value: c,
}));

const SEGMENTED_STATUS_OPTIONS = [
  { label: 'All', value: '' },
  { label: 'Active', value: 'Active' },
  { label: 'Drafts', value: 'Draft' },
];

const STOCK_OPTIONS = [
  { label: 'In Stock (>10)', value: 'in_stock' },
  { label: 'Low Stock (1–10)', value: 'low_stock' },
  { label: 'Out of Stock (0)', value: 'out_of_stock' },
];

const SORT_OPTIONS = [
  { label: 'Newest first', value: 'createdAt:desc' },
  { label: 'Oldest first', value: 'createdAt:asc' },
  { label: 'Name (A–Z)', value: 'name:asc' },
  { label: 'Name (Z–A)', value: 'name:desc' },
  { label: 'Price (Low–High)', value: 'price:asc' },
  { label: 'Price (High–Low)', value: 'price:desc' },
  { label: 'Stock (Low–High)', value: 'stock:asc' },
  { label: 'Stock (High–Low)', value: 'stock:desc' },
];

export function ProductFilters({
  search,
  category,
  status,
  stockStatus,
  sortBy,
  sortOrder,
  hasActiveFilters,
  onSearchChange,
  onClearSearch,
  onCategoryChange,
  onStatusChange,
  onStockStatusChange,
  onSortChange,
  onReset,
}) {
  const sortValue = `${sortBy}:${sortOrder}`;

  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-[var(--sp-border)] bg-white p-3">
      <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:flex-1">
          <div className="relative flex-1 sm:max-w-[280px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sp-text-muted)]"
              aria-hidden="true"
            />
            <input
              id="product-search-input"
              type="search"
              aria-label="Search products by name or SKU"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search name or SKU..."
              className="block h-9 w-full rounded-[7px] border border-[var(--sp-border-strong)] bg-[var(--sp-bg-secondary)]/60 pr-8 pl-8 text-[13px] text-[var(--sp-text-primary)] placeholder:text-[var(--sp-text-muted)] focus-visible:border-[var(--sp-accent)] focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
            />
            {search ? (
              <button
                type="button"
                onClick={() => (onClearSearch ? onClearSearch() : onSearchChange(''))}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[var(--sp-text-secondary)] hover:text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div
            role="group"
            aria-label="Publication status filter"
            className="inline-flex h-9 items-center self-start rounded-[8px] border border-[var(--sp-border)] bg-[var(--sp-bg-secondary)] p-0.5"
          >
            {SEGMENTED_STATUS_OPTIONS.map((option) => {
              const selected = status === option.value;
              return (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onStatusChange(option.value)}
                  className={cn(
                    'h-[30px] rounded-[6px] px-3 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]',
                    selected
                      ? 'bg-white text-[var(--sp-text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-[var(--sp-text-secondary)] hover:text-[var(--sp-text-primary)]',
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden items-center gap-1 text-[12px] font-medium text-[var(--sp-text-secondary)] xl:inline-flex">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          </span>

          <div className="w-full sm:w-[155px]">
            <Select
              id="filter-category"
              aria-label="Filter by category"
              value={category}
              placeholderOption="All categories"
              options={CATEGORY_OPTIONS}
              onChange={(event) => onCategoryChange(event.target.value)}
            />
          </div>

          <div className="w-full sm:w-[145px]">
            <Select
              id="filter-stock"
              aria-label="Filter by stock availability"
              value={stockStatus}
              placeholderOption="All stock"
              options={STOCK_OPTIONS}
              onChange={(event) => onStockStatusChange(event.target.value)}
            />
          </div>

          <div className="w-full sm:w-[155px]">
            <Select
              id="sort-products"
              aria-label="Sort products"
              value={sortValue}
              options={SORT_OPTIONS}
              onChange={(event) => {
                const [field, order] = event.target.value.split(':');
                onSortChange(field, order);
              }}
            />
          </div>

          {hasActiveFilters ? (
            <Button variant="ghost" size="sm" onClick={onReset}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset filters
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
