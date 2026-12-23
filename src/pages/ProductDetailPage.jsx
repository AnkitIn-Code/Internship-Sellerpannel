import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  InventoryStatusBadge,
  PublicationStatusBadge,
} from '@/features/products/components/InventoryStatusBadge';
import {
  useDeleteProductMutation,
  useProductQuery,
} from '@/features/products/hooks/useProducts';
import { useSettings } from '@/features/settings/useSettings';
import { useToast } from '@/hooks/useToast';
import { ApiError } from '@/utils/apiClient';
import { formatCurrency, formatDate } from '@/utils/format';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { lowStockThreshold } = useSettings();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const productQuery = useProductQuery(id);
  const deleteMutation = useDeleteProductMutation();
  const product = productQuery.data;

  const handleConfirmDelete = async () => {
    if (!product) {
      return;
    }
    try {
      await deleteMutation.mutateAsync(product.id);
      showToast({
        variant: 'success',
        title: 'Product deleted',
        description: `"${product.name}" (${product.sku}) was removed.`,
      });
      setConfirmDeleteOpen(false);
      navigate('/products');
    } catch (error) {
      showToast({
        variant: 'error',
        title: 'Delete failed',
        description:
          error instanceof Error
            ? error.message
            : 'Unable to delete the selected product.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 rounded text-[12px] font-medium text-[var(--sp-text-secondary)] hover:text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Products
        </Link>
      </div>

      {!id ? (
        <ErrorState
          title="Invalid product ID"
          message="No product ID was provided in the route."
          action={
            <Link
              to="/products"
              className="inline-flex h-8 items-center rounded-[7px] border border-[var(--sp-border-strong)] bg-white px-3 text-[12px] font-medium text-[var(--sp-text-primary)] hover:bg-[var(--sp-bg-hover)]"
            >
              Return to Products
            </Link>
          }
        />
      ) : productQuery.isLoading ? (
        <div className="flex justify-center rounded-[10px] border border-[var(--sp-border)] bg-white py-16">
          <LoadingSpinner label="Loading product details..." />
        </div>
      ) : productQuery.isError ? (
        <ErrorState
          title="Product not found"
          message={
            productQuery.error instanceof Error
              ? productQuery.error.message
              : 'This product could not be found or loaded.'
          }
          onRetry={
            productQuery.error instanceof ApiError &&
            productQuery.error.status === 404
              ? undefined
              : () => {
                  void productQuery.refetch();
                }
          }
          action={
            <Link
              to="/products"
              className="inline-flex h-8 items-center rounded-[7px] border border-[var(--sp-border-strong)] bg-white px-3 text-[12px] font-medium text-[var(--sp-text-primary)] hover:bg-[var(--sp-bg-hover)]"
            >
              Return to Products
            </Link>
          }
        />
      ) : product ? (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-[24px] leading-tight font-semibold tracking-tight text-[var(--sp-text-primary)]">
                {product.name}
              </h1>
              <p className="mt-1 font-mono text-[12px] text-[var(--sp-text-secondary)]">
                SKU: {product.sku}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setConfirmDeleteOpen(true)}
                className="text-[#B91C1C] hover:bg-[#FEE2E2]/50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </Button>
              <Link
                to={`/products/${product.id}/edit`}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[7px] bg-[var(--sp-accent)] px-3 text-[12px] font-medium text-white hover:bg-[var(--sp-accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)] focus-visible:ring-offset-2"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Product</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(240px,340px)_1fr]">
            <section
              aria-label="Product media"
              className="rounded-[10px] border border-[var(--sp-border)] bg-white p-4"
            >
              <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-[8px] border border-[var(--sp-border)] bg-[var(--sp-bg-secondary)]">
                <img
                  src={product.imageUrl ?? '/placeholders/default.svg'}
                  alt={product.name}
                  onError={(event) => {
                    event.currentTarget.src = '/placeholders/default.svg';
                  }}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 text-[12px] text-[var(--sp-text-secondary)]">
                <span>{product.category}</span>
                <span className="font-mono">{product.sku}</span>
              </div>
            </section>

            <section
              aria-label="Product information"
              className="space-y-5 rounded-[10px] border border-[var(--sp-border)] bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sp-border)] pb-3">
                <h2 className="text-[15px] font-semibold text-[var(--sp-text-primary)]">
                  Product Information
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <PublicationStatusBadge status={product.status} />
                  <InventoryStatusBadge stock={product.stock} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-[8px] border border-[var(--sp-border)] bg-[var(--sp-bg-secondary)] px-3.5 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-text-secondary)]">
                    Unit Price
                  </p>
                  <p className="mt-1 text-[18px] font-semibold tabular-nums text-[var(--sp-text-primary)]">
                    {formatCurrency(product.price)}
                  </p>
                </div>

                <div className="rounded-[8px] border border-[var(--sp-border)] bg-[var(--sp-bg-secondary)] px-3.5 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-text-secondary)]">
                    Available Stock
                  </p>
                  <p className="mt-1 text-[18px] font-semibold tabular-nums text-[var(--sp-text-primary)]">
                    {product.stock.toLocaleString()}
                  </p>
                </div>

                <div className="rounded-[8px] border border-[var(--sp-border)] bg-[var(--sp-bg-secondary)] px-3.5 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-text-secondary)]">
                    Retail Value
                  </p>
                  <p className="mt-1 text-[18px] font-semibold tabular-nums text-[var(--sp-text-primary)]">
                    {formatCurrency(product.price * product.stock)}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 border-t border-[var(--sp-border)] pt-4 text-[13px] sm:grid-cols-2">
                <div>
                  <dt className="text-[12px] text-[var(--sp-text-secondary)]">
                    SKU
                  </dt>
                  <dd className="mt-0.5 font-mono font-medium text-[var(--sp-text-primary)]">
                    {product.sku}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--sp-text-secondary)]">
                    Category
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--sp-text-primary)]">
                    {product.category}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--sp-text-secondary)]">
                    Product ID
                  </dt>
                  <dd className="mt-0.5 font-mono text-[var(--sp-text-primary)]">
                    {product.id}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--sp-text-secondary)]">
                    Low-stock threshold
                  </dt>
                  <dd className="mt-0.5 text-[var(--sp-text-primary)] tabular-nums">
                    {lowStockThreshold} units
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--sp-text-secondary)]">
                    Created
                  </dt>
                  <dd className="mt-0.5 text-[var(--sp-text-primary)]">
                    {formatDate(product.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--sp-text-secondary)]">
                    Last updated
                  </dt>
                  <dd className="mt-0.5 text-[var(--sp-text-primary)]">
                    {formatDate(product.updatedAt)}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          <ConfirmationDialog
            open={confirmDeleteOpen}
            onClose={() => setConfirmDeleteOpen(false)}
            onConfirm={() => {
              void handleConfirmDelete();
            }}
            loading={deleteMutation.isPending}
            title="Delete product"
            description={`Are you sure you want to delete "${product.name}" (SKU: ${product.sku})? This action cannot be undone.`}
            confirmLabel="Delete Product"
          />
        </>
      ) : null}
    </div>
  );
}
