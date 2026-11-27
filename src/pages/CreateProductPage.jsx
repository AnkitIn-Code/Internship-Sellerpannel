import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ProductForm } from '@/features/products/components/ProductForm';
import { useCreateProductMutation } from '@/features/products/hooks/useProducts';
import { useToast } from '@/hooks/useToast';
import { ApiError } from '@/utils/apiClient';

export function CreateProductPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const createMutation = useCreateProductMutation();
  const [submitError, setSubmitError] = useState(null);

  const handleSubmit = async (values) => {
    setSubmitError(null);
    try {
      const created = await createMutation.mutateAsync(values);
      showToast({
        variant: 'success',
        title: 'Product created',
        description: `"${created.name}" (${created.sku}) was added to the catalog.`,
      });
      navigate('/products');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to create product.';
      if (!(error instanceof ApiError && error.field === 'sku')) {
        setSubmitError(message);
      }
      showToast({
        variant: 'error',
        title: 'Could not create product',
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
          Create Product
        </h1>
        <p className="mt-1 text-[13px] text-[var(--sp-text-secondary)]">
          Add a new product to the SellerPanel catalog and set initial stock
          and publication status.
        </p>
      </div>

      <ProductForm
        isSubmitting={createMutation.isPending}
        submitError={submitError}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/products')}
      />
    </div>
  );
}
