import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Package,
  XCircle,
} from 'lucide-react';
import { DashboardSummaryCard } from '@/features/dashboard/components/DashboardSummaryCard';
import { LowStockTable } from '@/features/dashboard/components/LowStockTable';
import { useInventorySummaryQuery } from '@/features/products/hooks/useProducts';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

export function DashboardPage() {
  const { data, isLoading, isError, error, refetch } =
    useInventorySummaryQuery();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] leading-tight font-semibold tracking-tight text-[var(--sp-text-primary)]">
            Catalog Overview
          </h1>
          <p className="mt-1 text-[13px] text-[var(--sp-text-secondary)]">
            Monitor product catalog totals, publication counts, and items
            requiring restock.
          </p>
        </div>

        <Link
          to="/products"
          className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-[7px] bg-[var(--sp-accent)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--sp-accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] focus-visible:ring-offset-2 sm:self-auto"
        >
          <span>Open Product Catalog</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {isLoading ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="space-y-2.5 rounded-[10px] border border-[var(--sp-border)] bg-white p-4"
              >
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-7 w-16" />
                <Skeleton className="h-3 w-32" />
              </div>
            ))}
          </div>
          <div className="space-y-3 rounded-[10px] border border-[var(--sp-border)] bg-white p-4">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-44 w-full" />
          </div>
        </>
      ) : isError ? (
        <ErrorState
          title="Unable to load inventory summary"
          message={
            error instanceof Error
              ? error.message
              : 'An unexpected error occurred while loading dashboard statistics.'
          }
          onRetry={() => {
            void refetch();
          }}
        />
      ) : data ? (
        <>
          <section
            aria-label="Inventory summary"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <DashboardSummaryCard
              title="Total Products"
              value={data.totalProducts}
              description="All SKUs in catalog"
              icon={Package}
              tone="neutral"
            />
            <DashboardSummaryCard
              title="Active Products"
              value={data.activeProducts}
              description="Published and visible"
              icon={CheckCircle2}
              tone="success"
            />
            <DashboardSummaryCard
              title="Low Stock"
              value={data.lowStockProducts}
              description="1 to 10 units remaining"
              icon={AlertTriangle}
              tone="warning"
            />
            <DashboardSummaryCard
              title="Out of Stock"
              value={data.outOfStockProducts}
              description="0 units remaining"
              icon={XCircle}
              tone="danger"
            />
          </section>

          <section aria-labelledby="low-stock-heading" className="space-y-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2
                  id="low-stock-heading"
                  className="text-[16px] font-semibold text-[var(--sp-text-primary)]"
                >
                  Low-Stock Products
                </h2>
                <p className="text-[12px] text-[var(--sp-text-secondary)]">
                  Lowest-stock items (1–10 units) sorted by remaining quantity.
                </p>
              </div>
              <Link
                to="/products?stockStatus=low_stock"
                className="rounded text-[12px] font-medium text-[var(--sp-accent)] hover:text-[var(--sp-accent-hover)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
              >
                View all low-stock products
              </Link>
            </div>

            <LowStockTable items={data.lowStockItems} />
          </section>
        </>
      ) : null}
    </div>
  );
}
