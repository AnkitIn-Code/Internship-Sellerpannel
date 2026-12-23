import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import { apiFetch } from '@/utils/apiClient';

export function useWorkspaceQuery(resource, params = {}, enabled = true) {
  return useQuery({
    queryKey: ['business', resource, params],
    queryFn: () =>
      apiFetch('/api/' + resource + '?' + new URLSearchParams(params)),
    enabled,
    placeholderData:
      resource === 'orders'
        ? keepPreviousData
        : undefined,
  });
}
export function useOrderStatusMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) =>
      apiFetch('/api/orders/' + id + '/status', {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['business'] }),
  });
}
