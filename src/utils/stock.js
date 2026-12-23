import { getSettings } from '@/features/settings/settingsStore';
export const LOW_STOCK_THRESHOLD = 10;

export function getStockAvailability(stock) {
  if (stock <= 0) {
    return 'out_of_stock';
  }
  if (stock <= getSettings().lowStockThreshold) {
    return 'low_stock';
  }
  return 'in_stock';
}

export function getStockAvailabilityLabel(availability) {
  switch (availability) {
    case 'out_of_stock':
      return 'Out of Stock';
    case 'low_stock':
      return 'Low Stock';
    case 'in_stock':
      return 'In Stock';
  }
}
