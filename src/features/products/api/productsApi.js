import { apiFetch } from '@/utils/apiClient';

export const productsQueryKeys = {
  all: ['products'],
  lists: () => ['products', 'list'],
  list: (params) => ['products', 'list', params],
  detail: (id) => ['products', 'detail', id],
};

function buildProductsQueryString(params) {
  const searchParams = new URLSearchParams();
  if (params.search) {
    searchParams.set('search', params.search);
  }
  if (params.category) {
    searchParams.set('category', params.category);
  }
  if (params.status) {
    searchParams.set('status', params.status);
  }
  if (params.stockStatus) {
    searchParams.set('stockStatus', params.stockStatus);
  }
  if (params.sortBy) {
    searchParams.set('sortBy', params.sortBy);
  }
  if (params.sortOrder) {
    searchParams.set('sortOrder', params.sortOrder);
  }
  if (params.page) {
    searchParams.set('page', String(params.page));
  }
  if (params.pageSize) {
    searchParams.set('pageSize', String(params.pageSize));
  }
  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

export function fetchProducts(params, signal) {
  return apiFetch(`/api/products${buildProductsQueryString(params)}`, {
    signal,
  });
}

export async function fetchProductById(id, signal) {
  const res = await apiFetch(`/api/products/${encodeURIComponent(id)}`, {
    signal,
  });
  return res.data;
}

export async function createProduct(input) {
  const res = await apiFetch('/api/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function updateProduct(id, input) {
  const res = await apiFetch(`/api/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function deleteProduct(id) {
  const res = await apiFetch(`/api/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return res.data;
}

export async function bulkUpdateProducts(payload) {
  const res = await apiFetch('/api/products/bulk', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.data;
}
