import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  bulkUpdateProducts,
  createProduct,
  deleteProduct,
  fetchProductById,
  fetchProducts,
  productsQueryKeys,
  updateProduct,
} from '../api/productsApi';
import {
  fetchInventorySummary,
  inventorySummaryQueryKey,
} from '@/features/dashboard/api/dashboardApi';

export function useInventorySummaryQuery() {
  return useQuery({
    queryKey: inventorySummaryQueryKey,
    queryFn: ({ signal }) => fetchInventorySummary(signal),
  });
}

export function useProductsQuery(params) {
  return useQuery({
    queryKey: productsQueryKeys.list(params),
    queryFn: ({ signal }) => fetchProducts(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useProductQuery(id) {
  return useQuery({
    queryKey: productsQueryKeys.detail(id ?? ''),
    queryFn: ({ signal }) => fetchProductById(id, signal),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => createProduct(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productsQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: inventorySummaryQueryKey }),
      ]);
    },
  });
}

export function useUpdateProductMutation(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => updateProduct(id, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productsQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: productsQueryKeys.detail(id) }),
        queryClient.invalidateQueries({ queryKey: inventorySummaryQueryKey }),
      ]);
    },
  });
}

export function useDeleteProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteProduct(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productsQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: inventorySummaryQueryKey }),
      ]);
    },
  });
}

export function useBulkUpdateProductsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => bulkUpdateProducts(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productsQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: inventorySummaryQueryKey }),
      ]);
    },
  });
}
