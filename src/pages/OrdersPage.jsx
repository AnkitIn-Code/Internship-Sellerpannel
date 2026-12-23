import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useDebounce } from '@/hooks/useDebounce';
import { useWorkspaceQuery } from '@/features/workspace/api';
import {
  PageHeader,
  MetricCard,
  Panel,
  QueryState,
  DataTable,
  Cell,
  OrderStatus,
  TablePagination,
  SortSelect,
} from '@/features/workspace/components';
import {
  ORDER_STATUSES,
  money,
  displayDate,
} from '@/features/analytics/calculations';
import { OrderDetails } from '@/features/orders/OrderDetails';

export default function OrdersPage() {
  const [url, setUrl] = useSearchParams();
  const [params, setParams] = useState({
    page: 1,
    pageSize: 25,
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const query = useWorkspaceQuery('orders', { ...params, search: debounced });
  const d = query.data;
  const update = (patch) =>
    setParams((prev) => ({ ...prev, ...patch, page: 1 }));
  return (
    <div className="space-y-5">
      <PageHeader
        title="Orders"
        description="Review orders and update their status."
      />
      {d && (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {['Total', 'Pending', 'Shipped', 'Delivered'].map((s) => (
            <MetricCard
              key={s}
              label={s + ' orders'}
              value={d.summary[s].toLocaleString()}
              note="All historical orders"
            />
          ))}
        </div>
      )}
      <Panel>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            label="Search orders"
            placeholder="Order ID or buyer"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              update({});
            }}
          />
          <Select
            label="Order status"
            value={params.status}
            onChange={(e) => update({ status: e.target.value })}
            options={[
              { value: '', label: 'All statuses' },
              ...ORDER_STATUSES.map((s) => ({ value: s, label: s })),
            ]}
          />
          <SortSelect
            value={params.sortBy + ':' + params.sortOrder}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(':');
              update({ sortBy, sortOrder });
            }}
            options={[
              ['createdAt:desc', 'Newest first'],
              ['createdAt:asc', 'Oldest first'],
              ['amount:desc', 'Amount: highest first'],
              ['amount:asc', 'Amount: lowest first'],
            ]}
          />
        </div>
      </Panel>
      <QueryState query={query}>
        {d && (
          <Panel title="Order history">
            <DataTable
              headers={[
                'Order ID',
                'Buyer',
                'Date',
                'Items',
                'Amount',
                'Status',
                'Actions',
              ]}
              empty={!d.data.length}
            >
              {d.data.map((o) => (
                <tr key={o.id} className="hover:bg-app">
                  <Cell>{o.id}</Cell>
                  <Cell>{o.buyer}</Cell>
                  <Cell>{displayDate(o.createdAt)}</Cell>
                  <Cell numeric>{o.itemCount}</Cell>
                  <Cell numeric>{money(o.total)}</Cell>
                  <Cell>
                    <OrderStatus status={o.status} />
                  </Cell>
                  <Cell>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label={'View ' + o.id}
                      onClick={() => setUrl({ order: o.id })}
                    >
                      View details
                    </Button>
                  </Cell>
                </tr>
              ))}
            </DataTable>
            <TablePagination
              meta={d.meta}
              setParams={setParams}
              itemLabel="orders"
            />
          </Panel>
        )}
      </QueryState>
      {url.get('order') && (
        <OrderDetails
          key={url.get('order')}
          id={url.get('order')}
          onClose={() => setUrl({})}
        />
      )}
    </div>
  );
}
