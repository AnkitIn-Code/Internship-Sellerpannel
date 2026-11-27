import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ProductForm } from '@/features/products/components/ProductForm';
import {
  useProductQuery,
  useUpdateProductMutation,
} from '@/features/products/hooks/useProducts';
import { useToast } from '@/hooks/useToast';
import { ApiError } from '@/utils/apiClient';

export function EditProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [submitError, setSubmitError] = useState(null);

  const productQuery = useProductQuery(id);
  const updateMutation = useUpdateProductMutation(id ?? '');

  const handleSubmit = async (values) => {
    if (!id) {
      return;
    }
    setSubmitError(null);
    try {
      const updated = await updateMutation.mutateAsync(values);
      showToast({
        variant: 'success',
        title: 'Product updated',
        description: `"${updated.name}" (${updated.sku}) was saved.`,
      });
      navigate('/products');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update product.';
      if (!(error instanceof ApiError && error.field === 'sku')) {
        setSubmitError(message);
      }
      showToast({
        variant: 'error',
        title: 'Could not update product',
        description: message,
      });
      throw error;
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 rounded text-[12px] font-medium text-[var(--sp-text-secondary)] hover:text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Products
        </Link>
        <h1 className="mt-2 text-[24px] leading-tight font-semibold tracking-tight text-[var(--sp-text-primary)]">
          Edit Product
        </h1>
        <p className="mt-1 text-[13px] text-[var(--sp-text-secondary)]">
          Update catalog details, inventory count, publication status, or
          product image.
        </p>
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
      ) : productQuery.data ? (
        <ProductForm
          key={productQuery.data.id}
          initialData={productQuery.data}
          isSubmitting={updateMutation.isPending}
          submitError={submitError}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/products')}
        />
      ) : null}
    </div>
  );
}
