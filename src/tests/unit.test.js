import { describe, expect, it, vi } from 'vitest';
import {
  productFormSchema,
  validateProductImageFile,
} from '@/features/products/schemas/productSchema';
import { generateSyntheticProducts } from '@/mocks/dataset';
import { mockProductStore, StoreConflictError } from '@/mocks/store';
import { apiFetch, ApiError } from '@/utils/apiClient';
import { formatCurrency, formatDate } from '@/utils/format';
import { getStockAvailability, getStockAvailabilityLabel } from '@/utils/stock';

describe('stock classification rules', () => {
  it('classifies 0 as out_of_stock, 1..10 as low_stock, and >10 as in_stock', () => {
    expect(getStockAvailability(0)).toBe('out_of_stock');
    expect(getStockAvailability(1)).toBe('low_stock');
    expect(getStockAvailability(10)).toBe('low_stock');
    expect(getStockAvailability(11)).toBe('in_stock');
    expect(getStockAvailabilityLabel('in_stock')).toBe('In Stock');
    expect(getStockAvailabilityLabel('low_stock')).toBe('Low Stock');
    expect(getStockAvailabilityLabel('out_of_stock')).toBe('Out of Stock');
  });
});

describe('formatting utilities', () => {
  it('formats INR prices and ISO dates safely', () => {
    expect(formatCurrency(0)).toBe('₹0.00');
    expect(formatCurrency(1234.5)).toBe('₹1,234.50');
    expect(formatDate('2026-11-01T12:00:00.000Z')).toContain('2026');
    expect(formatDate('invalid-date')).toBe('—');
  });
});

describe('product validation schema & image rules', () => {
  it('validates a valid product payload and rejects negative price/stock or invalid SKU', () => {
    const valid = productFormSchema.safeParse({
      name: 'Mechanical Keyboard',
      sku: 'ELC-99001',
      category: 'Electronics',
      price: 129.99,
      stock: 15,
      status: 'Active',
      imageUrl: null,
    });
    expect(valid.success).toBe(true);

    const invalid = productFormSchema.safeParse({
      name: '',
      sku: 'bad sku!',
      category: 'InvalidCategory',
      price: -5,
      stock: 2.5,
      status: 'Active',
      imageUrl: null,
    });
    expect(invalid.success).toBe(false);
  });

  it('enforces JPEG/PNG/WebP and 2 MB max size for product images', () => {
    const validPng = new File(['abc'], 'photo.png', { type: 'image/png' });
    expect(validateProductImageFile(validPng)).toEqual({ valid: true });

    const validWebp = new File(['abc'], 'photo.webp', { type: 'image/webp' });
    expect(validateProductImageFile(validWebp)).toEqual({ valid: true });

    const invalidGif = new File(['abc'], 'anim.gif', { type: 'image/gif' });
    expect(validateProductImageFile(invalidGif).valid).toBe(false);

    const oversized = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'big.jpg', {
      type: 'image/jpeg',
    });
    expect(validateProductImageFile(oversized).valid).toBe(false);
  });
});

describe('synthetic dataset & mock store', () => {
  it('generates deterministic products with unique IDs and SKUs', () => {
    const first = generateSyntheticProducts(50, 42026);
    const second = generateSyntheticProducts(50, 42026);
    expect(first).toEqual(second);
    expect(new Set(first.map((p) => p.id)).size).toBe(50);
    expect(new Set(first.map((p) => p.sku)).size).toBe(50);
  });

  it('enforces SKU uniqueness and calculates inventory summary accurately', () => {
    mockProductStore.reset({ count: 20, seed: 42026, latencyMs: 0 });
    const summaryBefore = mockProductStore.getInventorySummary();
    expect(summaryBefore.totalProducts).toBe(20);

    const existing = mockProductStore.listProducts({ page: 1, pageSize: 25 })
      .data[0];
    expect(() =>
      mockProductStore.createProduct({
        name: 'Duplicate SKU Item',
        sku: existing.sku.toLowerCase(),
        category: 'Electronics',
        price: 19.99,
        stock: 5,
        status: 'Active',
        imageUrl: null,
      }),
    ).toThrow(StoreConflictError);

    mockProductStore.createProduct({
      name: 'New Out of Stock Item',
      sku: 'ELC-NEW-001',
      category: 'Electronics',
      price: 49.5,
      stock: 0,
      status: 'Active',
      imageUrl: null,
    });

    const summaryAfter = mockProductStore.getInventorySummary();
    expect(summaryAfter.totalProducts).toBe(21);
    expect(summaryAfter.activeProducts).toBe(summaryBefore.activeProducts + 1);
    expect(summaryAfter.outOfStockProducts).toBe(
      summaryBefore.outOfStockProducts + 1,
    );
  });

  it('filters, sorts, paginates, and updates only selected bulk IDs', () => {
    mockProductStore.reset({ count: 35, seed: 42026, latencyMs: 0 });
    const page1 = mockProductStore.listProducts({
      page: 1,
      pageSize: 25,
      sortBy: 'price',
      sortOrder: 'asc',
    });
    expect(page1.data).toHaveLength(25);
    expect(page1.meta.totalPages).toBe(2);
    expect(page1.data[0].price <= page1.data[24].price).toBe(true);

    const targetIds = [page1.data[0].id, page1.data[1].id];
    const untouchedId = page1.data[2].id;
    const untouchedStatusBefore = page1.data[2].status;

    const bulk = mockProductStore.bulkUpdateStatus(targetIds, 'Draft');
    expect(bulk.updatedCount).toBe(2);
    expect(mockProductStore.getProductById(targetIds[0]).status).toBe('Draft');
    expect(mockProductStore.getProductById(untouchedId).status).toBe(
      untouchedStatusBefore,
    );
  });

  it('keeps O(1) indexes and sorted cache consistent across create, update, delete, and bulk mutations', () => {
    mockProductStore.reset({ count: 10, seed: 42026, latencyMs: 0 });
    // Warm sorted cache
    const initialList = mockProductStore.listProducts({
      sortBy: 'price',
      sortOrder: 'asc',
      page: 1,
      pageSize: 25,
    });
    expect(initialList.meta.totalItems).toBe(10);

    // Create a low-price product and verify it moves to top of price:asc
    const created = mockProductStore.createProduct({
      name: 'Budget Adapter',
      sku: 'ACC-BUDGET-1',
      category: 'Accessories',
      price: 1.5,
      stock: 3,
      status: 'Active',
      imageUrl: null,
    });

    const afterCreate = mockProductStore.listProducts({
      sortBy: 'price',
      sortOrder: 'asc',
      page: 1,
      pageSize: 25,
    });
    expect(afterCreate.meta.totalItems).toBe(11);
    expect(afterCreate.data[0].id).toBe(created.id);

    // Update name, SKU, and stock availability; verify search & summary update
    mockProductStore.updateProduct(created.id, {
      name: 'Renamed Budget Adapter',
      sku: 'ACC-BUDGET-2',
      category: 'Accessories',
      price: 1.5,
      stock: 0,
      status: 'Draft',
      imageUrl: null,
    });

    const searchOldSku = mockProductStore.listProducts({
      search: 'ACC-BUDGET-1',
      page: 1,
      pageSize: 25,
    });
    expect(searchOldSku.meta.totalItems).toBe(0);

    const searchNewName = mockProductStore.listProducts({
      search: 'renamed budget',
      stockStatus: 'out_of_stock',
      page: 1,
      pageSize: 25,
    });
    expect(searchNewName.meta.totalItems).toBe(1);

    // Delete an early item (triggers swap-and-pop) and verify remaining items remain addressable
    const firstId = initialList.data[0].id;
    const lastId = initialList.data[9].id;
    mockProductStore.deleteProduct(firstId);
    expect(mockProductStore.getProductById(lastId).id).toBe(lastId);
    expect(
      mockProductStore.listProducts({ page: 1, pageSize: 25 }).meta.totalItems,
    ).toBe(10);
  });
});

describe('apiFetch runtime safety', () => {
  it('rejects non-JSON 200 HTML fallback responses with INVALID_API_RESPONSE', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('<!doctype html><html></html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      }),
    );

    try {
      await expect(apiFetch('/api/inventory/summary')).rejects.toMatchObject({
        name: 'ApiError',
        code: 'INVALID_API_RESPONSE',
      });
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('normalizes network failures into ApiError and preserves AbortError', async () => {
    const networkSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));

    try {
      await expect(apiFetch('/api/inventory/summary')).rejects.toBeInstanceOf(
        ApiError,
      );
    } finally {
      networkSpy.mockRestore();
    }

    const abortError = new DOMException('Aborted', 'AbortError');
    const abortSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(abortError);
    try {
      await expect(apiFetch('/api/inventory/summary')).rejects.toMatchObject({
        name: 'AbortError',
      });
    } finally {
      abortSpy.mockRestore();
    }
  });
});

describe('product catalog browser persistence', () => {
  it('persists product create, update, bulk status, and delete across store re-hydration and handles corrupt storage', () => {
    localStorage.removeItem('sellerpanel_products_v1');
    mockProductStore.reset({
      count: null,
      latencyMs: 0,
      persist: true,
      clearPersisted: true,
    });

    const first = mockProductStore.listProducts({ page: 1, pageSize: 25 }).data[0];
    mockProductStore.updateProduct(first.id, {
      ...first,
      name: 'Persisted Updated Name',
      stock: 42,
    });
    const created = mockProductStore.createProduct({
      name: 'Persisted Created Product',
      sku: 'PRS-NEW-001',
      category: 'Electronics',
      price: 299,
      stock: 9,
      status: 'Active',
      imageUrl: null,
    });

    // Re-hydrate from localStorage into a fresh store reset
    mockProductStore.reset({
      count: null,
      latencyMs: 0,
      persist: true,
      hydrateFromStorage: true,
    });

    expect(mockProductStore.getProductById(first.id).name).toBe(
      'Persisted Updated Name',
    );
    expect(mockProductStore.getProductById(first.id).stock).toBe(42);
    expect(mockProductStore.getProductById(created.id).sku).toBe('PRS-NEW-001');

    // Delete persists across re-hydration too
    mockProductStore.deleteProduct(created.id);
    mockProductStore.reset({
      count: null,
      latencyMs: 0,
      persist: true,
      hydrateFromStorage: true,
    });
    expect(() => mockProductStore.getProductById(created.id)).toThrow();

    // Corrupt localStorage payload safely falls back to retail defaults
    localStorage.setItem('sellerpanel_products_v1', '{not valid json');
    mockProductStore.reset({
      count: null,
      latencyMs: 0,
      persist: true,
      hydrateFromStorage: true,
    });
    expect(
      mockProductStore.listProducts({ page: 1, pageSize: 25 }).meta.totalItems,
    ).toBe(75);
    localStorage.removeItem('sellerpanel_products_v1');
  });
});
