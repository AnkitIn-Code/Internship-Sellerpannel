import { apiFetch } from '@/utils/apiClient';

export const inventorySummaryQueryKey = ['inventory', 'summary'];

export function fetchInventorySummary(signal) {
  return apiFetch('/api/inventory/summary', { signal });
}
