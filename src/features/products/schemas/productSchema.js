import { z } from 'zod';
import {
  PRODUCT_CATEGORIES,
  PUBLICATION_STATUSES,
} from '@/features/products/types/product';

export const MAX_IMAGE_FILE_SIZE_BYTES = 2 * 1024 * 1024;
export const ACCEPTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Product name is required.')
    .max(120, 'Product name must be 120 characters or fewer.'),
  sku: z
    .string()
    .trim()
    .min(1, 'SKU is required.')
    .max(40, 'SKU must be 40 characters or fewer.')
    .regex(
      /^[A-Za-z0-9_-]+$/,
      'SKU may only contain letters, numbers, hyphens, and underscores.',
    ),
  category: z.enum(PRODUCT_CATEGORIES, {
    errorMap: () => ({ message: 'Select a valid product category.' }),
  }),
  price: z
    .number({
      required_error: 'Price is required.',
      invalid_type_error: 'Enter a valid numeric price.',
    })
    .finite('Price must be a finite number.')
    .min(0, 'Price must be 0 or greater.')
    .max(1_000_000, 'Price cannot exceed 1,000,000.'),
  stock: z
    .number({
      required_error: 'Stock quantity is required.',
      invalid_type_error: 'Enter a valid whole number.',
    })
    .int('Stock quantity must be a whole number.')
    .min(0, 'Stock quantity must be 0 or greater.')
    .max(1_000_000, 'Stock quantity cannot exceed 1,000,000.'),
  status: z.enum(PUBLICATION_STATUSES, {
    errorMap: () => ({ message: 'Select a valid publication status.' }),
  }),
  imageUrl: z.string().nullable(),
});

export function validateProductImageFile(file) {
  if (!ACCEPTED_IMAGE_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Only JPEG, PNG, and WebP images are supported.',
    };
  }

  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image file size must be 2 MB or smaller.',
    };
  }

  return { valid: true };
}
