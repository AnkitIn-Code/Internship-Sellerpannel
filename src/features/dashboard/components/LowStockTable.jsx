import { Link } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import {
  InventoryStatusBadge,
  PublicationStatusBadge,
} from '@/features/products/components/InventoryStatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';

export function LowStockTable({ items }) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="No low-stock products"
        description="All products currently have either healthy stock levels above the configured threshold or are marked out of stock."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-[10px] border border-[var(--sp-border)] bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--sp-border)] text-left text-[13px]">
          <thead className="bg-[var(--sp-bg-secondary)] text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-text-secondary)]">
            <tr>
              <th scope="col" className="px-4 py-2.5">
                Product Name
              </th>
              <th scope="col" className="px-4 py-2.5">
                SKU
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Available Stock
              </th>
              <th scope="col" className="px-4 py-2.5">
                Status
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sp-border)] bg-white">
            {items.map((product) => (
              <tr
                key={product.id}
                className="h-[50px] hover:bg-[var(--sp-bg-hover)]/70"
              >
                <td className="px-4 py-2.5 font-medium text-[var(--sp-text-primary)]">
                  {product.name}
                </td>
                <td className="px-4 py-2.5 font-mono text-[12px] text-[var(--sp-text-secondary)]">
                  {product.sku}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="inline-flex items-center justify-end gap-2">
                    <span className="font-medium text-[var(--sp-text-primary)] tabular-nums">
                      {product.stock}
                    </span>
                    <InventoryStatusBadge stock={product.stock} />
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  <PublicationStatusBadge status={product.status} />
                </td>
                <td className="px-4 py-2.5 text-right">
                  <Link
                    to={`/products/${product.id}/edit`}
                    aria-label={`Edit ${product.name}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-[var(--sp-border-strong)] bg-white px-2.5 text-[12px] font-medium text-[var(--sp-text-primary)] hover:bg-[var(--sp-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
