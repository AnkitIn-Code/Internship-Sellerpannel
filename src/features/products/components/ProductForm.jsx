import { useSettings } from '@/features/settings/useSettings';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ProductImagePreview } from './ProductImagePreview';
import { productFormSchema } from '@/features/products/schemas/productSchema';
import {
  PRODUCT_CATEGORIES,
  PUBLICATION_STATUSES,
} from '@/features/products/types/product';
import { ApiError } from '@/utils/apiClient';

const CATEGORY_OPTIONS = PRODUCT_CATEGORIES.map((category) => ({
  label: category,
  value: category,
}));

const STATUS_OPTIONS = PUBLICATION_STATUSES.map((status) => ({
  label: status,
  value: status,
}));

export function ProductForm({
  initialData,
  isSubmitting = false,
  submitError,
  onSubmit,
  onCancel,
}) {
  const { lowStockThreshold } = useSettings();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: initialData?.name ?? '',
      sku: initialData?.sku ?? '',
      category: initialData?.category ?? 'Electronics',
      price: initialData?.price ?? 0,
      stock: initialData?.stock ?? 0,
      status: initialData?.status ?? 'Draft',
      imageUrl: initialData?.imageUrl ?? null,
    },
  });

  const handleValidSubmit = async (values) => {
    try {
      await onSubmit(values);
    } catch (error) {
      if (error instanceof ApiError && error.field === 'sku') {
        setError('sku', { type: 'server', message: error.message });
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit(handleValidSubmit)}
      noValidate
      className="space-y-6 rounded-[10px] border border-[var(--sp-border)] bg-white p-5 sm:p-6"
    >
      {submitError ? (
        <div
          role="alert"
          className="rounded-[8px] border border-[#FECACA] bg-[#FEE2E2]/60 px-4 py-3 text-[13px] text-[#B91C1C]"
        >
          {submitError}
        </div>
      ) : null}

      <section className="space-y-4">
        <div className="border-b border-[var(--sp-border)] pb-2">
          <h2 className="text-[15px] font-semibold text-[var(--sp-text-primary)]">
            Catalog Details
          </h2>
          <p className="text-[12px] text-[var(--sp-text-secondary)]">
            Core product identity and publication visibility.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Product name"
              required
              placeholder="e.g. Wireless Ergonomic Keyboard"
              disabled={isSubmitting}
              error={errors.name?.message}
              {...register('name')}
            />
          </div>

          <Input
            label="SKU"
            required
            placeholder="e.g. ELC-01001"
            hint="Unique identifier using letters, numbers, hyphens, or underscores."
            disabled={isSubmitting}
            error={errors.sku?.message}
            {...register('sku')}
          />

          <Select
            label="Category"
            required
            disabled={isSubmitting}
            options={CATEGORY_OPTIONS}
            error={errors.category?.message}
            {...register('category')}
          />

          <Select
            label="Publication status"
            required
            disabled={isSubmitting}
            options={STATUS_OPTIONS}
            error={errors.status?.message}
            {...register('status')}
          />
        </div>
      </section>

      <section className="space-y-4">
        <div className="border-b border-[var(--sp-border)] pb-2">
          <h2 className="text-[15px] font-semibold text-[var(--sp-text-primary)]">
            Pricing & Inventory
          </h2>
          <p className="text-[12px] text-[var(--sp-text-secondary)]">
            Unit pricing and available warehouse stock.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Price (INR)"
            type="number"
            step="0.01"
            min="0"
            required
            disabled={isSubmitting}
            error={errors.price?.message}
            {...register('price', { valueAsNumber: true })}
          />

          <Input
            label="Stock quantity"
            type="number"
            step="1"
            min="0"
            required
            hint={`0 = Out of Stock, 1–${lowStockThreshold} = Low Stock, >${lowStockThreshold} = In Stock.`}
            disabled={isSubmitting}
            error={errors.stock?.message}
            {...register('stock', { valueAsNumber: true })}
          />
        </div>
      </section>

      <section className="space-y-3">
        <div className="border-b border-[var(--sp-border)] pb-2">
          <h2 className="text-[15px] font-semibold text-[var(--sp-text-primary)]">
            Media
          </h2>
        </div>

        <Controller
          name="imageUrl"
          control={control}
          render={({ field }) => (
            <ProductImagePreview
              value={field.value}
              onChange={field.onChange}
              disabled={isSubmitting}
            />
          )}
        />
      </section>

      <div className="flex items-center justify-end gap-2.5 border-t border-[var(--sp-border)] pt-4">
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Save Product
        </Button>
      </div>
    </form>
  );
}
