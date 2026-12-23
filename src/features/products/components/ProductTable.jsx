import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Checkbox } from '@/components/ui/Checkbox';
import {
  InventoryStatusBadge,
  PublicationStatusBadge,
} from './InventoryStatusBadge';
import { ProductRowActions } from './ProductRowActions';
import { formatCurrency } from '@/utils/format';

const columnHelper = createColumnHelper();

function SortHeaderButton({
  label,
  field,
  activeField,
  activeOrder,
  onSortChange,
  alignRight = false,
}) {
  const isActive = activeField === field;
  const nextOrder = isActive && activeOrder === 'asc' ? 'desc' : 'asc';

  return (
    <button
      type="button"
      onClick={() => onSortChange(field, nextOrder)}
      className={`inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[var(--sp-text-secondary)] hover:text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] rounded ${
        alignRight ? 'justify-end' : 'text-left'
      }`}
    >
      <span>{label}</span>
      {isActive ? (
        activeOrder === 'asc' ? (
          <ArrowUp
            className="h-3 w-3 text-[var(--sp-accent)]"
            aria-hidden="true"
          />
        ) : (
          <ArrowDown
            className="h-3 w-3 text-[var(--sp-accent)]"
            aria-hidden="true"
          />
        )
      ) : (
        <ArrowUpDown
          className="h-3 w-3 text-[var(--sp-text-muted)]"
          aria-hidden="true"
        />
      )}
    </button>
  );
}

export function ProductTable({
  products,
  selectedIds,
  sortBy,
  sortOrder,
  onToggleSelectAll,
  onToggleSelectRow,
  onSortChange,
  onRequestDelete,
}) {
  const allOnPageSelected =
    products.length > 0 && products.every((p) => selectedIds.has(p.id));
  const someOnPageSelected =
    !allOnPageSelected && products.some((p) => selectedIds.has(p.id));

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'select',
        header: () => (
          <Checkbox
            aria-label="Select all products on this page"
            checked={allOnPageSelected}
            indeterminate={someOnPageSelected}
            onChange={onToggleSelectAll}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            aria-label={`Select ${row.original.name}`}
            checked={selectedIds.has(row.original.id)}
            onChange={() => onToggleSelectRow(row.original.id)}
          />
        ),
      }),
      columnHelper.accessor('name', {
        header: () => (
          <SortHeaderButton
            label="Product"
            field="name"
            activeField={sortBy}
            activeOrder={sortOrder}
            onSortChange={onSortChange}
          />
        ),
        cell: ({ row }) => {
          const src = row.original.imageUrl ?? '/placeholders/default.svg';
          return (
            <Link
              to={`/products/${row.original.id}`}
              className="group flex items-center gap-3 rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
            >
              <img
                src={src}
                alt=""
                width={34}
                height={34}
                loading="lazy"
                onError={(event) => {
                  event.currentTarget.src = '/placeholders/default.svg';
                }}
                className="h-[34px] w-[34px] shrink-0 rounded-[7px] border border-[var(--sp-border)] bg-[var(--sp-bg-secondary)] object-cover"
              />
              <span className="font-medium text-[var(--sp-text-primary)] group-hover:text-[var(--sp-accent)] group-hover:underline">
                {row.original.name}
              </span>
            </Link>
          );
        },
      }),
      columnHelper.accessor('sku', {
        header: () => 'SKU',
        cell: (info) => (
          <span className="font-mono text-[12px] text-[var(--sp-text-secondary)]">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('category', {
        header: () => 'Category',
        cell: (info) => (
          <span className="text-[var(--sp-text-secondary)]">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('price', {
        meta: { align: 'right' },
        header: () => (
          <div className="flex justify-end">
            <SortHeaderButton
              label="Price"
              field="price"
              activeField={sortBy}
              activeOrder={sortOrder}
              onSortChange={onSortChange}
              alignRight
            />
          </div>
        ),
        cell: (info) => (
          <div className="text-right font-medium text-[var(--sp-text-primary)] tabular-nums">
            {formatCurrency(info.getValue())}
          </div>
        ),
      }),
      columnHelper.accessor('stock', {
        meta: { align: 'right' },
        header: () => (
          <div className="flex justify-end">
            <SortHeaderButton
              label="Stock"
              field="stock"
              activeField={sortBy}
              activeOrder={sortOrder}
              onSortChange={onSortChange}
              alignRight
            />
          </div>
        ),
        cell: (info) => {
          const stock = info.getValue();
          return (
            <div className="flex items-center justify-end gap-2">
              <span className="font-medium text-[var(--sp-text-primary)] tabular-nums">
                {stock}
              </span>
              <InventoryStatusBadge stock={stock} />
            </div>
          );
        },
      }),
      columnHelper.accessor('status', {
        header: () => 'Status',
        cell: (info) => <PublicationStatusBadge status={info.getValue()} />,
      }),
      columnHelper.display({
        id: 'actions',
        header: () => (
          <div className="relative flex justify-end">
            <span className="sr-only">Actions</span>
          </div>
        ),
        cell: ({ row }) => (
          <ProductRowActions
            product={row.original}
            onRequestDelete={onRequestDelete}
          />
        ),
      }),
    ],
    [
      allOnPageSelected,
      someOnPageSelected,
      selectedIds,
      sortBy,
      sortOrder,
      onToggleSelectAll,
      onToggleSelectRow,
      onSortChange,
      onRequestDelete,
    ],
  );

  const table = useReactTable({
    data: products,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    manualPagination: true,
    getRowId: (row) => row.id,
  });

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-[var(--sp-border)] text-left text-[13px]">
        <thead className="bg-[var(--sp-bg-secondary)] text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-text-secondary)]">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  scope="col"
                  className="px-4 py-2.5 whitespace-nowrap"
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-[var(--sp-border)] bg-white">
          {table.getRowModel().rows.map((row) => {
            const isSelected = selectedIds.has(row.original.id);
            return (
              <tr
                key={row.id}
                data-selected={isSelected ? 'true' : undefined}
                className={
                  isSelected
                    ? 'h-[52px] bg-[var(--sp-accent-soft)]'
                    : 'h-[52px] hover:bg-[var(--sp-bg-hover)]/80'
                }
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className="px-4 py-2.5 whitespace-nowrap align-middle"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
