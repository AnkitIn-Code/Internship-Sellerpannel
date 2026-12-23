import { useSearchParams } from 'react-router-dom';
import { IndianRupee, ShoppingBag, Package, AlertTriangle } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { Select } from '@/components/ui/Select';
import { useWorkspaceQuery } from '@/features/workspace/api';
import { useInventorySummaryQuery } from '@/features/products/hooks/useProducts';
import {
  PageHeader,
  MetricCard,
  Panel,
  QueryState,
  TextLink,
  RecentOrders,
} from '@/features/workspace/components';
import { RevenueChart, BarsChart } from '@/features/analytics/Charts';
import {
  money,
  REFERENCE_DATE,
  displayDate,
} from '@/features/analytics/calculations';

function DashboardLoading() {
  return (
    <div aria-label="Loading overview" className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[126px] w-full" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-[300px] w-full" />
        <Skeleton className="h-[300px] w-full" />
      </div>
      <Skeleton className="h-[330px] w-full" />
    </div>
  );
}
export function DashboardPage() {
  const [params, setParams] = useSearchParams();
  const days = [7, 30, 90].includes(Number(params.get('days')))
    ? Number(params.get('days'))
    : 30;
  const query = useWorkspaceQuery('analytics/overview', { days });
  const inventory = useInventorySummaryQuery();
  const data = query.data;
  const stock = inventory.data;
  return (
    <div className="space-y-5">
      <PageHeader
        title="Business Overview"
        description="Your sales, orders and stock in one place."
      >
        <div className="w-40">
          <Select
            aria-label="Date range"
            value={days}
            onChange={(event) => setParams({ days: event.target.value })}
            options={[7, 30, 90].map((n) => ({
              value: n,
              label: 'Last ' + n + ' days',
            }))}
          />
        </div>
      </PageHeader>
      <p className="text-[12px] text-ink-secondary">
        Retail sample ending {displayDate(REFERENCE_DATE)} · INR demo prices.{' '}
        <a
          href="/data-source.html"
          target="_blank"
          rel="noreferrer"
          className="text-accent hover:underline"
        >
          About this dataset
        </a>
      </p>
      <QueryState query={query} fallback={<DashboardLoading />}>
        {data && (
          <div className="space-y-4">
            <section
              aria-label="Business summary"
              className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
              <MetricCard
                label="Total Revenue"
                value={money(data.current.revenue)}
                icon={IndianRupee}
                note="Completed sample orders"
              />
              <MetricCard
                label="Total Orders"
                value={data.current.orders.toLocaleString('en-IN')}
                icon={ShoppingBag}
                note={'Selected ' + days + ' days'}
              />
              <MetricCard
                label="Total Products"
                value={stock?.totalProducts.toLocaleString('en-IN') ?? '—'}
                icon={Package}
                note="Current catalog"
              />
              <MetricCard
                label="Low Stock"
                value={stock?.lowStockProducts.toLocaleString('en-IN') ?? '—'}
                icon={AlertTriangle}
                note="Products needing attention"
              />
            </section>
            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Sales">
                <RevenueChart data={data.timeline} />
              </Panel>
              <Panel title="Orders over time">
                <BarsChart
                  data={data.timeline.map((day) => ({
                    name: day.date.slice(5),
                    value: day.orders,
                  }))}
                />
              </Panel>
            </div>
            <Panel
              title="Recent orders"
              action={<TextLink to="/orders">View All Orders</TextLink>}
            >
              <RecentOrders orders={data.recentOrders} />
            </Panel>
            <Panel
              title="Inventory alerts"
              action={<TextLink to="/inventory">Open Inventory</TextLink>}
            >
              {inventory.isError ? (
                <p role="alert">
                  Inventory unavailable.{' '}
                  <button
                    className="text-accent"
                    onClick={() => inventory.refetch()}
                  >
                    Retry inventory
                  </button>
                </p>
              ) : stock ? (
                <p className="flex flex-wrap gap-3 text-[13px]">
                  <TextLink to="/inventory?stockStatus=low_stock">
                    {stock.lowStockProducts} low-stock products
                  </TextLink>
                  <TextLink to="/inventory?stockStatus=out_of_stock">
                    {stock.outOfStockProducts} out-of-stock products
                  </TextLink>
                  <span className="text-ink-secondary">
                    Current stock · unaffected by sales dates
                  </span>
                </p>
              ) : (
                <p>Loading inventory…</p>
              )}
            </Panel>
          </div>
        )}
      </QueryState>
    </div>
  );
}
