import {
  DEFAULT_DATASET_SEED,
  generateSyntheticProducts,
  resolveConfiguredDatasetSize,
} from './dataset';
import { getStockAvailability } from '@/utils/stock';

export class StoreConflictError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StoreConflictError';
    this.code = 'DUPLICATE_SKU';
    this.field = 'sku';
  }
}

export class StoreNotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StoreNotFoundError';
    this.code = 'PRODUCT_NOT_FOUND';
  }
}

class MockProductStore {
  constructor() {
    this.products = [];
    this.nextSequence = 1;
    this.latencyMs = 60;
    this.simulatedError = null;
    this.initialized = false;
  }

  ensureInitialized() {
    if (!this.initialized) {
      this.reset({
        count: resolveConfiguredDatasetSize(),
        seed: DEFAULT_DATASET_SEED,
      });
    }
  }

  reset(options) {
    const count = options?.count ?? resolveConfiguredDatasetSize();
    const seed = options?.seed ?? DEFAULT_DATASET_SEED;
    this.products = generateSyntheticProducts(count, seed);
    this.nextSequence = this.products.length + 1;
    this.latencyMs =
      options?.latencyMs ?? (import.meta.env.MODE === 'test' ? 0 : 60);
    this.simulatedError = null;
    this.initialized = true;
  }

  setLatency(ms) {
    this.latencyMs = Math.max(0, ms);
  }

  getLatency() {
    return this.latencyMs;
  }

  setSimulatedError(error) {
    this.simulatedError = error;
  }

  getSimulatedError() {
    return this.simulatedError;
  }

  listProducts(params) {
    this.ensureInitialized();

    const search = (params.search ?? '').trim().toLowerCase();
    const category = params.category ?? '';
    const status = params.status ?? '';
    const stockStatus = params.stockStatus ?? '';
    const sortBy = params.sortBy ?? 'createdAt';
    const sortOrder = params.sortOrder ?? 'desc';
    const pageSize =
      params.pageSize === 50 || params.pageSize === 100 ? params.pageSize : 25;

    const filtered = this.products.filter((product) => {
      if (search) {
        const matchesSearch =
          product.name.toLowerCase().includes(search) ||
          product.sku.toLowerCase().includes(search);
        if (!matchesSearch) {
          return false;
        }
      }
      if (category && product.category !== category) {
        return false;
      }
      if (status && product.status !== status) {
        return false;
      }
      if (stockStatus && getStockAvailability(product.stock) !== stockStatus) {
        return false;
      }
      return true;
    });

    const direction = sortOrder === 'asc' ? 1 : -1;
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name) * direction;
        case 'price':
          return (a.price - b.price) * direction;
        case 'stock':
          return (a.stock - b.stock) * direction;
        case 'createdAt':
          return a.createdAt.localeCompare(b.createdAt) * direction;
      }
    });

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const requestedPage = params.page ?? 1;
    const safePage = Math.min(Math.max(1, requestedPage), totalPages);
    const startIndex = (safePage - 1) * pageSize;

    return {
      data: filtered.slice(startIndex, startIndex + pageSize),
      meta: {
        page: safePage,
        pageSize,
        totalItems,
        totalPages,
      },
    };
  }

  getProductById(id) {
    this.ensureInitialized();
    const found = this.products.find((product) => product.id === id);
    if (!found) {
      throw new StoreNotFoundError(`Product with ID "${id}" was not found.`);
    }
    return found;
  }

  createProduct(input) {
    this.ensureInitialized();
    const normalizedSku = input.sku.trim();
    const duplicate = this.products.some(
      (product) => product.sku.toLowerCase() === normalizedSku.toLowerCase(),
    );
    if (duplicate) {
      throw new StoreConflictError(
        `A product with SKU "${normalizedSku}" already exists.`,
      );
    }

    const now = new Date().toISOString();
    const id = `prod-${String(this.nextSequence).padStart(5, '0')}`;
    this.nextSequence += 1;

    const created = {
      id,
      name: input.name.trim(),
      sku: normalizedSku,
      category: input.category,
      price: Number(input.price.toFixed(2)),
      stock: Math.trunc(input.stock),
      status: input.status,
      imageUrl: input.imageUrl,
      createdAt: now,
      updatedAt: now,
    };

    this.products.unshift(created);
    return created;
  }

  updateProduct(id, input) {
    this.ensureInitialized();
    const index = this.products.findIndex((product) => product.id === id);
    if (index === -1) {
      throw new StoreNotFoundError(`Product with ID "${id}" was not found.`);
    }

    const normalizedSku = input.sku.trim();
    const duplicate = this.products.some(
      (product) =>
        product.id !== id &&
        product.sku.toLowerCase() === normalizedSku.toLowerCase(),
    );
    if (duplicate) {
      throw new StoreConflictError(
        `A product with SKU "${normalizedSku}" already exists.`,
      );
    }

    const existing = this.products[index];
    const updated = {
      ...existing,
      name: input.name.trim(),
      sku: normalizedSku,
      category: input.category,
      price: Number(input.price.toFixed(2)),
      stock: Math.trunc(input.stock),
      status: input.status,
      imageUrl: input.imageUrl,
      updatedAt: new Date().toISOString(),
    };

    this.products[index] = updated;
    return updated;
  }

  deleteProduct(id) {
    this.ensureInitialized();
    const index = this.products.findIndex((product) => product.id === id);
    if (index === -1) {
      throw new StoreNotFoundError(`Product with ID "${id}" was not found.`);
    }
    this.products.splice(index, 1);
  }

  bulkUpdateStatus(ids, status) {
    this.ensureInitialized();
    const idSet = new Set(ids);
    const updatedIds = [];
    const now = new Date().toISOString();

    for (let i = 0; i < this.products.length; i += 1) {
      const product = this.products[i];
      if (idSet.has(product.id)) {
        this.products[i] = {
          ...product,
          status,
          updatedAt: now,
        };
        updatedIds.push(product.id);
      }
    }

    return {
      updatedCount: updatedIds.length,
      ids: updatedIds,
      status,
    };
  }

  getInventorySummary() {
    this.ensureInitialized();
    let activeProducts = 0;
    let lowStockProducts = 0;
    let outOfStockProducts = 0;
    const lowStockPool = [];

    for (let i = 0; i < this.products.length; i += 1) {
      const product = this.products[i];
      if (product.status === 'Active') {
        activeProducts += 1;
      }
      const availability = getStockAvailability(product.stock);
      if (availability === 'out_of_stock') {
        outOfStockProducts += 1;
      } else if (availability === 'low_stock') {
        lowStockProducts += 1;
        lowStockPool.push(product);
      }
    }

    lowStockPool.sort((a, b) => {
      if (a.stock !== b.stock) {
        return a.stock - b.stock;
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });

    return {
      totalProducts: this.products.length,
      activeProducts,
      lowStockProducts,
      outOfStockProducts,
      lowStockItems: lowStockPool.slice(0, 10),
    };
  }
}

export const mockProductStore = new MockProductStore();
