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
    this.nameLower = [];
    this.skuLower = [];
    this.createdAtMs = [];
    this.stockAvailability = [];
    this.seq = [];
    this.byId = new Map();
    this.skuToId = new Map();
    this.sortedCache = new Map();
    this.summaryCache = null;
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

  invalidateDerivedCaches({ keepSortCache = false } = {}) {
    if (!keepSortCache) {
      this.sortedCache.clear();
    }
    this.summaryCache = null;
  }

  getSortedIndices(sortBy, sortOrder) {
    const key = `${sortBy}:${sortOrder}`;
    let sorted = this.sortedCache.get(key);
    if (!sorted) {
      const n = this.products.length;
      const direction = sortOrder === 'asc' ? 1 : -1;
      const products = this.products;
      const createdAtMs = this.createdAtMs;
      const seq = this.seq;

      sorted = new Int32Array(n);
      for (let i = 0; i < n; i += 1) {
        sorted[i] = i;
      }

      if (sortBy === 'name') {
        sorted.sort((ia, ib) => {
          const nameA = products[ia].name;
          const nameB = products[ib].name;
          if (nameA === nameB) return 0;
          return (nameA < nameB ? -1 : 1) * direction;
        });
      } else if (sortBy === 'price') {
        sorted.sort(
          (ia, ib) => (products[ia].price - products[ib].price) * direction,
        );
      } else if (sortBy === 'stock') {
        sorted.sort(
          (ia, ib) => (products[ia].stock - products[ib].stock) * direction,
        );
      } else {
        sorted.sort((ia, ib) => {
          const diff = (createdAtMs[ia] - createdAtMs[ib]) * direction;
          if (diff !== 0) return diff;
          return (seq[ia] - seq[ib]) * direction;
        });
      }

      this.sortedCache.set(key, sorted);
    }
    return sorted;
  }

  reset(options) {
    const count = options?.count ?? resolveConfiguredDatasetSize();
    const seed = options?.seed ?? DEFAULT_DATASET_SEED;
    const rawProducts = generateSyntheticProducts(count, seed);
    const len = rawProducts.length;

    this.products = rawProducts;
    this.nameLower = new Array(len);
    this.skuLower = new Array(len);
    this.createdAtMs = new Array(len);
    this.stockAvailability = new Array(len);
    this.seq = new Array(len);
    this.byId.clear();
    this.skuToId.clear();
    this.invalidateDerivedCaches();

    for (let i = 0; i < len; i += 1) {
      const p = rawProducts[i];
      const skuL = p.sku.toLowerCase();
      this.nameLower[i] = p.name.toLowerCase();
      this.skuLower[i] = skuL;
      this.createdAtMs[i] = Date.parse(p.createdAt) || 0;
      this.stockAvailability[i] = getStockAvailability(p.stock);
      this.seq[i] = i + 1;
      this.byId.set(p.id, i);
      this.skuToId.set(skuL, p.id);
    }

    this.nextSequence = len + 1;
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

    const orderedIndices = this.getSortedIndices(sortBy, sortOrder);
    const hasFilter = Boolean(search || category || status || stockStatus);

    let totalItems;
    let totalPages;
    let safePage;
    let data;

    if (!hasFilter) {
      totalItems = orderedIndices.length;
      totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
      const requestedPage = params.page ?? 1;
      safePage = Math.min(Math.max(1, requestedPage), totalPages);
      const startIndex = (safePage - 1) * pageSize;
      const sliceEnd = Math.min(startIndex + pageSize, totalItems);
      data = new Array(Math.max(0, sliceEnd - startIndex));
      for (let i = startIndex; i < sliceEnd; i += 1) {
        data[i - startIndex] = this.products[orderedIndices[i]];
      }
    } else {
      const matched = [];
      const products = this.products;
      const skuLower = this.skuLower;
      const nameLower = this.nameLower;
      const stockAvail = this.stockAvailability;

      for (let i = 0; i < orderedIndices.length; i += 1) {
        const idx = orderedIndices[i];
        if (stockStatus && stockAvail[idx] !== stockStatus) {
          continue;
        }
        const product = products[idx];
        if (category && product.category !== category) {
          continue;
        }
        if (status && product.status !== status) {
          continue;
        }
        if (
          search &&
          !skuLower[idx].includes(search) &&
          !nameLower[idx].includes(search)
        ) {
          continue;
        }
        matched.push(product);
      }

      totalItems = matched.length;
      totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
      const requestedPage = params.page ?? 1;
      safePage = Math.min(Math.max(1, requestedPage), totalPages);
      const startIndex = (safePage - 1) * pageSize;
      data = matched.slice(startIndex, startIndex + pageSize);
    }

    return {
      data,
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
    const index = this.byId.get(id);
    if (index === undefined) {
      throw new StoreNotFoundError(`Product with ID "${id}" was not found.`);
    }
    return this.products[index];
  }

  createProduct(input) {
    this.ensureInitialized();
    const normalizedSku = input.sku.trim();
    const skuLower = normalizedSku.toLowerCase();
    if (this.skuToId.has(skuLower)) {
      throw new StoreConflictError(
        `A product with SKU "${normalizedSku}" already exists.`,
      );
    }

    const now = new Date().toISOString();
    const seq = this.nextSequence;
    const id = `prod-${String(seq).padStart(5, '0')}`;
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

    const newIndex = this.products.length;
    this.products.push(created);
    this.nameLower.push(created.name.toLowerCase());
    this.skuLower.push(skuLower);
    this.createdAtMs.push(Date.parse(now) || 0);
    this.stockAvailability.push(getStockAvailability(created.stock));
    this.seq.push(seq);
    this.byId.set(created.id, newIndex);
    this.skuToId.set(skuLower, created.id);
    this.invalidateDerivedCaches();

    return created;
  }

  updateProduct(id, input) {
    this.ensureInitialized();
    const index = this.byId.get(id);
    if (index === undefined) {
      throw new StoreNotFoundError(`Product with ID "${id}" was not found.`);
    }

    const normalizedSku = input.sku.trim();
    const skuLower = normalizedSku.toLowerCase();
    const existingOwner = this.skuToId.get(skuLower);
    if (existingOwner !== undefined && existingOwner !== id) {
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

    const previousSkuLower = this.skuLower[index];
    if (previousSkuLower !== skuLower) {
      this.skuToId.delete(previousSkuLower);
      this.skuToId.set(skuLower, id);
    }

    this.products[index] = updated;
    this.nameLower[index] = updated.name.toLowerCase();
    this.skuLower[index] = skuLower;
    this.stockAvailability[index] = getStockAvailability(updated.stock);
    this.invalidateDerivedCaches();
    return updated;
  }

  deleteProduct(id) {
    this.ensureInitialized();
    const index = this.byId.get(id);
    if (index === undefined) {
      throw new StoreNotFoundError(`Product with ID "${id}" was not found.`);
    }

    this.skuToId.delete(this.skuLower[index]);
    this.byId.delete(id);

    const lastIndex = this.products.length - 1;
    if (index !== lastIndex) {
      const movedProduct = this.products[lastIndex];
      this.products[index] = movedProduct;
      this.nameLower[index] = this.nameLower[lastIndex];
      this.skuLower[index] = this.skuLower[lastIndex];
      this.createdAtMs[index] = this.createdAtMs[lastIndex];
      this.stockAvailability[index] = this.stockAvailability[lastIndex];
      this.seq[index] = this.seq[lastIndex];
      this.byId.set(movedProduct.id, index);
    }

    this.products.pop();
    this.nameLower.pop();
    this.skuLower.pop();
    this.createdAtMs.pop();
    this.stockAvailability.pop();
    this.seq.pop();
    this.invalidateDerivedCaches();
  }

  bulkUpdateStatus(ids, status) {
    this.ensureInitialized();
    const updatedIds = [];
    const now = new Date().toISOString();
    const seen = new Set();

    for (let i = 0; i < ids.length; i += 1) {
      const id = ids[i];
      if (seen.has(id)) continue;
      seen.add(id);

      const index = this.byId.get(id);
      if (index !== undefined) {
        const current = this.products[index];
        this.products[index] = {
          ...current,
          status,
          updatedAt: now,
        };
        updatedIds.push(id);
      }
    }

    if (updatedIds.length > 0) {
      // Status updates do not affect name, price, stock, or createdAt sort order.
      this.invalidateDerivedCaches({ keepSortCache: true });
    }

    return {
      updatedCount: updatedIds.length,
      ids: updatedIds,
      status,
    };
  }

  getInventorySummary() {
    this.ensureInitialized();
    if (this.summaryCache) {
      return this.summaryCache;
    }

    let activeProducts = 0;
    let lowStockProducts = 0;
    let outOfStockProducts = 0;
    const lowStockPool = [];

    for (let i = 0; i < this.products.length; i += 1) {
      const product = this.products[i];
      if (product.status === 'Active') {
        activeProducts += 1;
      }
      const stockState = this.stockAvailability[i];
      if (stockState === 'out_of_stock') {
        outOfStockProducts += 1;
      } else if (stockState === 'low_stock') {
        lowStockProducts += 1;
        lowStockPool.push(product);
      }
    }

    lowStockPool.sort((a, b) => {
      if (a.stock !== b.stock) {
        return a.stock - b.stock;
      }
      return a.updatedAt > b.updatedAt ? -1 : a.updatedAt < b.updatedAt ? 1 : 0;
    });

    this.summaryCache = {
      totalProducts: this.products.length,
      activeProducts,
      lowStockProducts,
      outOfStockProducts,
      lowStockItems: lowStockPool.slice(0, 10),
    };
    return this.summaryCache;
  }
}

export const mockProductStore = new MockProductStore();
