import { Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { money, displayDate } from '@/features/analytics/calculations';

export function PageHeader({ title, description, children }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-[13px] text-ink-secondary">{description}</p>
      </div>
      {children}
    </div>
  );
}
export function Panel({ title, action, children, className = '' }) {
  return (
    <section
      aria-label={title}
      className={
        'min-w-0 rounded-[10px] border border-line bg-white p-4 ' + className
      }
    >
      {title && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function MetricCard({ label, value, change, icon = Package, note }) {
  const Icon = icon;
  return (
    <div className="min-h-[126px] rounded-[10px] border border-line bg-white p-2">
      <div className="h-full rounded-[7px] bg-app px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] text-ink-secondary">{label}</p>
          <Icon size={15} aria-hidden="true" className="shrink-0 text-accent" />
        </div>
        <p className="my-1 break-words text-[26px] leading-tight font-semibold tabular-nums">
          {value}
        </p>
        {change !== undefined ? (
          <p
            className={
              'text-[12px] ' +
              (change > 0
                ? 'text-green-700'
                : change < 0
                  ? 'text-red-700'
                  : 'text-ink-secondary')
            }
          >
            {change === null
              ? 'No prior-period baseline'
              : (change > 0 ? '+' : '') +
                change.toFixed(1) +
                '% vs previous period'}
          </p>
        ) : (
          <p className="text-[12px] text-ink-secondary">{note}</p>
        )}
      </div>
    </div>
  );
}
export function QueryState({ query, children, chart = false, fallback }) {
  if (query.isPending)
    return (
      fallback ?? (
        <div aria-label="Loading data" className="space-y-4">
          <Skeleton className="h-[126px] w-full" />
          <Skeleton className={chart ? 'h-[290px] w-full' : 'h-64 w-full'} />
        </div>
      )
    );
  if (query.isError)
    return (
      <ErrorState
        title="Unable to load data"
        message={query.error.message}
        onRetry={() => query.refetch()}
      />
    );
  return children;
}
export function DataTable({ headers, children, empty = false }) {
  return (
    <div className="overflow-x-auto rounded-[8px] border border-line">
      <table className="w-full text-left text-[13px]">
        <thead className="bg-app text-[11px] uppercase tracking-wide text-ink-secondary">
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                scope="col"
                className="whitespace-nowrap px-3 py-2.5 font-semibold"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {empty ? (
            <tr>
              <td
                colSpan={headers.length}
                className="p-6 text-center text-ink-secondary"
              >
                No matching records.
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}
export function Cell({ children, numeric = false }) {
  return (
    <td
      className={
        'whitespace-nowrap px-3 py-3 ' +
        (numeric ? 'text-right tabular-nums' : '')
      }
    >
      {children}
    </td>
  );
}
export function OrderStatus({ status }) {
  return (
    <Badge
      variant={
        {
          Pending: 'warning',
          Shipped: 'neutral',
          Delivered: 'success',
          Cancelled: 'danger',
        }[status]
      }
    >
      {status}
    </Badge>
  );
}
export function RecentOrders({ orders }) {
  return (
    <DataTable
      headers={['Order ID', 'Buyer', 'Date', 'Amount', 'Status']}
      empty={!orders.length}
    >
      {orders.map((o) => (
        <tr key={o.id} className="hover:bg-app">
          <Cell>
            <Link
              className="text-accent hover:underline"
              to={'/orders?order=' + o.id}
            >
              {o.id}
            </Link>
          </Cell>
          <Cell>{o.buyer}</Cell>
          <Cell>{displayDate(o.createdAt)}</Cell>
          <Cell numeric>{money(o.total)}</Cell>
          <Cell>
            <OrderStatus status={o.status} />
          </Cell>
        </tr>
      ))}
    </DataTable>
  );
}
export function TablePagination({ meta, setParams, itemLabel }) {
  return (
    <Pagination
      {...meta}
      itemLabel={itemLabel}
      onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
      onPageSizeChange={(pageSize) =>
        setParams((prev) => ({ ...prev, pageSize, page: 1 }))
      }
    />
  );
}
export function SortSelect({ value, onChange, options }) {
  return (
    <Select
      label="Sort by"
      value={value}
      onChange={onChange}
      options={options.map(([value, label]) => ({ value, label }))}
    />
  );
}
export function TextLink({ to, children }) {
  return (
    <Link
      to={to}
      className="rounded text-[12px] font-medium text-accent hover:underline focus-visible:ring-2 focus-visible:ring-accent"
    >
      {children}
    </Link>
  );
}
