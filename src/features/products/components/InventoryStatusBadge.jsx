import { useSettings } from '@/features/settings/useSettings';
import { Badge } from '@/components/ui/Badge';
import {
  getStockAvailability,
  getStockAvailabilityLabel,
} from '@/utils/stock';

const STOCK_BADGE_VARIANT = {
  in_stock: 'success',
  low_stock: 'warning',
  out_of_stock: 'danger',
};

export function InventoryStatusBadge({ stock }) {
  useSettings();
  const availability = getStockAvailability(stock);
  return (
    <Badge variant={STOCK_BADGE_VARIANT[availability]} dot>
      {getStockAvailabilityLabel(availability)}
    </Badge>
  );
}

export function PublicationStatusBadge({ status }) {
  return (
    <Badge variant={status === 'Active' ? 'success' : 'neutral'} dot>
      {status}
    </Badge>
  );
}
