import retailOrders from './data/retail-orders.json';
import {
  calculateAnalytics,
  ORDER_STATUSES,
  orderTotal,
  STATUS_TRANSITIONS,
} from '@/features/analytics/calculations';

export const loadRetailOrders = () => structuredClone(retailOrders);

export function paginate(rows, params) {
  const pageSize = [25, 50, 100].includes(Number(params.pageSize))
    ? Number(params.pageSize)
    : 25;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(
    totalPages,
    Math.max(1, Math.trunc(Number(params.page)) || 1),
  );
  return {
    data: rows.slice((page - 1) * pageSize, page * pageSize),
    meta: { page, pageSize, totalPages, totalItems: rows.length },
  };
}
function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}
class BusinessStore {
  reset() {
    this.orders = null;
  }
  ensure() {
    if (!this.orders) this.orders = loadRetailOrders();
  }
  decorate(order) {
    return {
      ...order,
      total: orderTotal(order),
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    };
  }
  getOrder(id) {
    this.ensure();
    const order = this.orders.find((order) => order.id === id);
    if (!order) fail('Order not found.', 404);
    return this.decorate(order);
  }
  listOrders(params) {
    this.ensure();
    const search = (params.search ?? '').trim().toLowerCase();
    const direction = params.sortOrder === 'asc' ? 1 : -1;
    const rows = this.orders
      .map((order) => this.decorate(order))
      .filter(
        (order) =>
          (!search ||
            order.id.toLowerCase().includes(search) ||
            order.buyer.toLowerCase().includes(search)) &&
          (!params.status || order.status === params.status),
      )
      .sort(
        (a, b) =>
          direction *
          (params.sortBy === 'amount'
            ? a.total - b.total
            : a.createdAt.localeCompare(b.createdAt)),
      );
    return {
      ...paginate(rows, params),
      summary: Object.fromEntries(
        ['Total', ...ORDER_STATUSES].map((status) => [
          status,
          status === 'Total'
            ? this.orders.length
            : this.orders.filter((order) => order.status === status).length,
        ]),
      ),
    };
  }
  updateStatus(id, status) {
    this.ensure();
    const order = this.orders.find((order) => order.id === id);
    if (!order) fail('Order not found.', 404);
    if (!STATUS_TRANSITIONS[order.status].includes(status))
      fail('This order status transition is not allowed.', 409);
    order.status = status;
    order.updatedAt = new Date().toISOString();
    return this.decorate(order);
  }
  analytics(days) {
    this.ensure();
    if (![7, 30, 90].includes(days)) fail('Choose a 7, 30, or 90 day range.');
    const result = calculateAnalytics(this.orders, days);
    return {
      ...result,
      recentOrders: result.recentOrders.map((order) => this.decorate(order)),
    };
  }
}
export const businessStore = new BusinessStore();
