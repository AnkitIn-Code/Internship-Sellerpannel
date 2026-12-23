import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import {
  useWorkspaceQuery,
  useOrderStatusMutation,
} from '@/features/workspace/api';
import {
  QueryState,
  DataTable,
  Cell,
  OrderStatus,
} from '@/features/workspace/components';
import {
  STATUS_TRANSITIONS,
  money,
  displayDate,
} from '@/features/analytics/calculations';

export function OrderDetails({ id, onClose }) {
  const query = useWorkspaceQuery('orders/' + id, {}, Boolean(id));
  const mutation = useOrderStatusMutation();
  const o = query.data?.data;
  return (
    <Modal
      open={Boolean(id)}
      onClose={onClose}
      title={'Order ' + id}
      description="Retail sample order · INR demo prices. Status changes do not alter stock."
      className="max-w-2xl"
    >
      <QueryState query={query}>
        {o && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="font-semibold">{o.buyer}</p>
                <p className="text-[12px] text-ink-secondary">
                  {displayDate(o.createdAt)}
                </p>
              </div>
              <OrderStatus status={o.status} />
            </div>
            <DataTable
              headers={['Product', 'Quantity', 'Unit price', 'Amount']}
            >
              {o.items.map((item, i) => (
                <tr key={i}>
                  <Cell>{item.productName}</Cell>
                  <Cell numeric>{item.quantity}</Cell>
                  <Cell numeric>{money(item.unitPrice)}</Cell>
                  <Cell numeric>{money(item.unitPrice * item.quantity)}</Cell>
                </tr>
              ))}
            </DataTable>
            <p className="text-right text-[16px] font-semibold">
              Order total: {money(o.total)}
            </p>
            {mutation.isError && (
              <p role="alert" className="text-red-700">
                {mutation.error.message}
              </p>
            )}
            {mutation.isSuccess && (
              <p role="status" className="text-green-700">
                Order status updated.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {STATUS_TRANSITIONS[o.status].map((status) => (
                <Button
                  key={status}
                  loading={mutation.isPending}
                  variant={status === 'Cancelled' ? 'secondary' : 'primary'}
                  onClick={() => mutation.mutate({ id: o.id, status })}
                >
                  Mark {status}
                </Button>
              ))}
              {!STATUS_TRANSITIONS[o.status].length && (
                <p className="text-[12px] text-ink-secondary">
                  This order is in a terminal state.
                </p>
              )}
            </div>
          </div>
        )}
      </QueryState>
    </Modal>
  );
}
