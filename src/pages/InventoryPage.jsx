import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useDebounce } from '@/hooks/useDebounce';
import {
  useProductsQuery,
  useInventorySummaryQuery,
} from '@/features/products/hooks/useProducts';
import { PRODUCT_CATEGORIES } from '@/features/products/types/product';
import { InventoryStatusBadge } from '@/features/products/components/InventoryStatusBadge';
import {
  PageHeader,
  MetricCard,
  Panel,
  QueryState,
  DataTable,
  Cell,
  TablePagination,
} from '@/features/workspace/components';
import { money } from '@/features/analytics/calculations';
import { StockAdjustment } from '@/features/inventory/StockAdjustment';
export default function InventoryPage() {
  const [url] = useSearchParams();
  const [params, setParams] = useState({
    page: 1,
    pageSize: 25,
    category: '',
    stockStatus: url.get('stockStatus') ?? '',
    sortBy: 'stock',
    sortOrder: 'asc',
  });
  const [search, setSearch] = useState('');
  const [product, setProduct] = useState(null);
  const debounced = useDebounce(search, 300);
  const query = useProductsQuery({ ...params, search: debounced });
  const summary = useInventorySummaryQuery();
  const d = summary.data;
  const update = (patch) => setParams((p) => ({ ...p, ...patch, page: 1 }));
  return (
    <div className="space-y-5">
      <PageHeader
        title="Inventory"
        description="Check stock levels and adjust available quantities."
      />
      {d && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
          <MetricCard
            label="Total inventory units"
            value={d.totalUnits.toLocaleString()}
            note="Available stock"
          />
          <MetricCard
            label="Inventory retail value"
            value={money(d.retailValue)}
            note="Selling price × stock, not cost"
          />
          <MetricCard
            label="Low-stock products"
            value={d.lowStockProducts.toLocaleString()}
            note="Within your stock threshold"
          />
          <MetricCard
            label="Out-of-stock products"
            value={d.outOfStockProducts.toLocaleString()}
            note="Zero available units"
          />
        </div>
      )}
      {summary.isError && (
        <p role="alert">
          Inventory summary unavailable.{' '}
          <Button
            size="sm"
            variant="secondary"
            onClick={() => summary.refetch()}
          >
            Retry summary
          </Button>
        </p>
      )}
      <Panel>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Input
            label="Search inventory"
            placeholder="Product name or SKU"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              update({});
            }}
          />
          <Select
            label="Category"
            value={params.category}
            onChange={(e) => update({ category: e.target.value })}
            options={[
              { value: '', label: 'All categories' },
              ...PRODUCT_CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
          />
          <Select
            label="Stock availability"
            value={params.stockStatus}
            onChange={(e) => update({ stockStatus: e.target.value })}
            options={[
              { value: '', label: 'All stock' },
              { value: 'in_stock', label: 'In Stock' },
              { value: 'low_stock', label: 'Low Stock' },
              { value: 'out_of_stock', label: 'Out of Stock' },
            ]}
          />
          <Select
            label="Sort quantity"
            value={params.sortOrder}
            onChange={(e) => update({ sortOrder: e.target.value })}
            options={[
              { value: 'asc', label: 'Quantity: lowest first' },
              { value: 'desc', label: 'Quantity: highest first' },
            ]}
          />
        </div>
      </Panel>
      <QueryState query={query}>
        {query.data && (
          <Panel title="Stock levels">
            <DataTable
              headers={[
                'Product',
                'SKU',
                'Category',
                'Quantity',
                'Stock status',
                'Retail value',
                'Actions',
              ]}
              empty={!query.data.data.length}
            >
              {query.data.data.map((p) => (
                <tr key={p.id} className="hover:bg-app">
                  <Cell>
                    <div className="flex items-center gap-2">
                      <img
                        src={p.imageUrl ?? '/placeholders/default.svg'}
                        onError={(e) => {
                          e.currentTarget.src = '/placeholders/default.svg';
                        }}
                        width="30"
                        height="30"
                        className="h-[30px] w-[30px] rounded-md object-cover"
                        alt=""
                      />
                      <Link
                        to={`/products/${p.id}`}
                        className="font-medium hover:text-[var(--sp-accent)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] rounded"
                      >
                        {p.name}
                      </Link>
                    </div>
                  </Cell>
                  <Cell>{p.sku}</Cell>
                  <Cell>{p.category}</Cell>
                  <Cell numeric>{p.stock}</Cell>
                  <Cell>
                    <InventoryStatusBadge stock={p.stock} />
                  </Cell>
                  <Cell numeric>
                    {money(Math.round(p.price * 100) * p.stock)}
                  </Cell>
                  <Cell>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label={'Adjust stock for ' + p.sku}
                      onClick={() => {
                        setProduct(p);
                      }}
                    >
                      Adjust stock
                    </Button>
                  </Cell>
                </tr>
              ))}
            </DataTable>
            <TablePagination
              meta={query.data.meta}
              setParams={setParams}
              itemLabel="products"
            />
          </Panel>
        )}
      </QueryState>
      {product && (
        <StockAdjustment
          product={product}
          onClose={() => {
            setProduct(null);
          }}
        />
      )}
    </div>
  );
}
