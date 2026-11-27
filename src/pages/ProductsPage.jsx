import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Package,
  Plus,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { DashboardSummaryCard } from '@/features/dashboard/components/DashboardSummaryCard';
import { BulkActionsToolbar } from '@/features/products/components/BulkActionsToolbar';
import { ProductFilters } from '@/features/products/components/ProductFilters';
import { ProductTable } from '@/features/products/components/ProductTable';
import { useProductFilters } from '@/features/products/hooks/useProductFilters';
import {
  useBulkUpdateProductsMutation,
  useDeleteProductMutation,
  useInventorySummaryQuery,
  useProductsQuery,
} from '@/features/products/hooks/useProducts';
import { useDebounce, SEARCH_DEBOUNCE_MS } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';

export function ProductsPage() {
  const { showToast } = useToast();
  const {
    filters,
    queryParams,
    hasActiveFilters,
    setSearch,
    setCategory,
    setStatus,
    setStockStatus,
    setSorting,
    setPage,
    setPageSize,
    resetFilters,
  } = useProductFilters();

  const summaryQuery = useInventorySummaryQuery();
  const [searchInput, setSearchInput] = useState(filters.search);
  const committedSearchRef = useRef(filters.search);
  const debouncedSearch = useDebounce(searchInput, SEARCH_DEBOUNCE_MS);

  // Sync external URL changes (e.g. browser Back/Forward or Reset) into the visible input.
  useEffect(() => {
    if (filters.search !== committedSearchRef.current) {
      committedSearchRef.current = filters.search;
      setSearchInput(filters.search);
    }
  }, [filters.search]);

  // Apply debounced search query to URL state without blocking immediate typing.
  useEffect(() => {
    if (debouncedSearch !== committedSearchRef.current) {
      committedSearchRef.current = debouncedSearch;
      setSearch(debouncedSearch);
    }
  }, [debouncedSearch, setSearch]);

  const handleClearSearch = useCallback(() => {
    committedSearchRef.current = '';
    setSearchInput('');
    setSearch('');
  }, [setSearch]);

  const handleResetFilters = useCallback(() => {
    committedSearchRef.current = '';
    setSearchInput('');
    resetFilters();
  }, [resetFilters]);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useProductsQuery(queryParams);
  const deleteMutation = useDeleteProductMutation();
  const bulkUpdateMutation = useBulkUpdateProductsMutation();

  const scopeKey = useMemo(() => JSON.stringify(queryParams), [queryParams]);
  const [selection, setSelection] = useState({
    scopeKey,
    ids: new Set(),
  });
  const [productToDelete, setProductToDelete] = useState(null);

  const products = useMemo(() => data?.data ?? [], [data?.data]);
  const meta = data?.meta;

  const selectedIds = useMemo(() => {
    if (selection.scopeKey !== scopeKey) {
      return new Set();
    }
    const visibleIdSet = new Set(products.map((product) => product.id));
    const reconciled = new Set();
    selection.ids.forEach((id) => {
      if (visibleIdSet.has(id)) {
        reconciled.add(id);
      }
    });
    return reconciled;
  }, [selection, scopeKey, products]);

  const handleToggleSelectAll = useCallback(() => {
    setSelection((prev) => {
      const currentIds = prev.scopeKey === scopeKey ? prev.ids : new Set();
      const allSelected =
        products.length > 0 && products.every((p) => currentIds.has(p.id));

      return {
        scopeKey,
        ids: allSelected ? new Set() : new Set(products.map((p) => p.id)),
      };
    });
  }, [products, scopeKey]);

  const handleToggleSelectRow = useCallback(
    (id) => {
      setSelection((prev) => {
        const next = new Set(prev.scopeKey === scopeKey ? prev.ids : undefined);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return { scopeKey, ids: next };
      });
    },
    [scopeKey],
  );

  const handleClearSelection = useCallback(() => {
    setSelection({ scopeKey, ids: new Set() });
  }, [scopeKey]);

  const handleBulkStatusUpdate = async (status) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) {
      return;
    }

    try {
      const result = await bulkUpdateMutation.mutateAsync({ ids, status });
      handleClearSelection();
      showToast({
        variant: 'success',
        title: `Updated ${result.updatedCount} ${result.updatedCount === 1 ? 'product' : 'products'}`,
        description: `Publication status set to ${status}.`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Bulk update failed',
        description:
          err instanceof Error
            ? err.message
            : 'Unable to update selected products.',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(productToDelete.id);
      setSelection((prev) => {
        if (prev.scopeKey !== scopeKey || !prev.ids.has(productToDelete.id)) {
          return prev;
        }
        const next = new Set(prev.ids);
        next.delete(productToDelete.id);
        return { scopeKey, ids: next };
      });
      showToast({
        variant: 'success',
        title: 'Product deleted',
        description: `"${productToDelete.name}" (${productToDelete.sku}) was removed.`,
      });
      setProductToDelete(null);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Delete failed',
        description:
          err instanceof Error
            ? err.message
            : 'Unable to delete the selected product.',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] leading-tight font-semibold tracking-tight text-[var(--sp-text-primary)]">
            Products
          </h1>
          <p className="mt-1 text-[13px] text-[var(--sp-text-secondary)]">
            Manage inventory, pricing and availability across your store.
          </p>
        </div>

        <Link
          to="/products/new"
          className="inline-flex h-9 items-center justify-center gap-1.5 self-start rounded-[7px] bg-[var(--sp-accent)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--sp-accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] focus-visible:ring-offset-2 sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Product</span>
        </Link>
      </div>

      {summaryQuery.isLoading ? (
        <div
          aria-hidden="true"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="min-h-[102px] rounded-[10px] border border-[var(--sp-border)] bg-white p-4"
            >
              <div className="flex min-h-7 items-center justify-between gap-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-7 w-7 rounded-[7px]" />
              </div>
              <Skeleton className="mt-2 h-8 w-16" />
            </div>
          ))}
        </div>
      ) : summaryQuery.data ? (
        <section
          aria-label="Catalog summary"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <DashboardSummaryCard
            title="Total Products"
            value={summaryQuery.data.totalProducts}
            icon={Package}
            tone="neutral"
          />
          <DashboardSummaryCard
            title="Active Products"
            value={summaryQuery.data.activeProducts}
            icon={CheckCircle2}
            tone="success"
          />
          <DashboardSummaryCard
            title="Low Stock"
            value={summaryQuery.data.lowStockProducts}
            icon={AlertTriangle}
            tone="warning"
          />
          <DashboardSummaryCard
            title="Out of Stock"
            value={summaryQuery.data.outOfStockProducts}
            icon={XCircle}
            tone="danger"
          />
        </section>
      ) : null}

      <ProductFilters
        search={searchInput}
        category={filters.category}
        status={filters.status}
        stockStatus={filters.stockStatus}
        sortBy={filters.sortBy}
        sortOrder={filters.sortOrder}
        hasActiveFilters={hasActiveFilters || Boolean(searchInput)}
        onSearchChange={setSearchInput}
        onClearSearch={handleClearSearch}
        onCategoryChange={setCategory}
        onStatusChange={setStatus}
        onStockStatusChange={setStockStatus}
        onSortChange={setSorting}
        onReset={handleResetFilters}
      />

      <BulkActionsToolbar
        selectedCount={selectedIds.size}
        loading={bulkUpdateMutation.isPending}
        onUpdateStatus={handleBulkStatusUpdate}
        onClearSelection={handleClearSelection}
      />

      {isLoading ? (
        <div
          aria-hidden="true"
          className="w-full min-w-0 overflow-hidden rounded-[10px] border border-[var(--sp-border)] bg-white"
        >
          <div className="flex h-[34px] items-center border-b border-[var(--sp-border)] bg-[var(--sp-bg-secondary)]/50 px-4">
            <Skeleton className="h-3.5 w-28" />
          </div>
          <div className="h-[37px] border-b border-[var(--sp-border)] bg-[var(--sp-bg-secondary)] px-4" />
          <div className="divide-y divide-[var(--sp-border)]">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div key={idx} className="flex h-[52px] items-center gap-4 px-4">
                <Skeleton className="h-4 w-4 rounded-[4px]" />
                <Skeleton className="h-[34px] w-[34px] rounded-[7px]" />
                <Skeleton className="h-4 w-44" />
                <Skeleton className="ml-auto h-4 w-20" />
                <Skeleton className="h-5 w-16" />
              </div>
            ))}
          </div>
          <div className="flex h-[57px] items-center justify-between border-t border-[var(--sp-border)] px-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-8 w-56" />
          </div>
        </div>
      ) : isError ? (
        <ErrorState
          title="Unable to load products"
          message={
            error instanceof Error
              ? error.message
              : 'An unexpected error occurred while fetching products.'
          }
          onRetry={() => {
            void refetch();
          }}
        />
      ) : products.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilters
              ? 'No matching products found'
              : 'No products in your catalog'
          }
          description={
            hasActiveFilters
              ? 'Try adjusting or clearing your search query and active filters.'
              : 'Create your first product to start managing inventory and publication status.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                Reset filters
              </Button>
            ) : (
              <Link
                to="/products/new"
                className="inline-flex h-8 items-center justify-center rounded-[7px] bg-[var(--sp-accent)] px-3 text-[12px] font-medium text-white hover:bg-[var(--sp-accent-hover)]"
              >
                Add Product
              </Link>
            )
          }
        />
      ) : (
        <div className="w-full min-w-0 overflow-hidden rounded-[10px] border border-[var(--sp-border)] bg-white">
          <div className="flex items-center justify-between border-b border-[var(--sp-border)] bg-[var(--sp-bg-secondary)]/50 px-4 py-2 text-[12px] text-[var(--sp-text-secondary)]">
            <span className="tabular-nums">
              {meta
                ? `${meta.totalItems.toLocaleString()} ${meta.totalItems === 1 ? 'product' : 'products'} found`
                : null}
            </span>
            {isFetching ? (
              <LoadingSpinner size="sm" label="Updating results..." />
            ) : null}
          </div>

          <ProductTable
            products={products}
            selectedIds={selectedIds}
            sortBy={filters.sortBy}
            sortOrder={filters.sortOrder}
            onToggleSelectAll={handleToggleSelectAll}
            onToggleSelectRow={handleToggleSelectRow}
            onSortChange={setSorting}
            onRequestDelete={setProductToDelete}
          />

          {meta ? (
            <Pagination
              page={meta.page}
              pageSize={meta.pageSize}
              totalItems={meta.totalItems}
              totalPages={meta.totalPages}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              disabled={isFetching}
            />
          ) : null}
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(productToDelete)}
        onClose={() => setProductToDelete(null)}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
        loading={deleteMutation.isPending}
        title="Delete product"
        description={
          productToDelete
            ? `Are you sure you want to delete "${productToDelete.name}" (SKU: ${productToDelete.sku})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Product"
      />
    </div>
  );
}
