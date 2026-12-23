import { formatCurrency } from '@/utils/format';
import source from '@/mocks/data/retail-source.json';
export const REFERENCE_DATE = source.referenceDate;
export const DAY_MS = 86400000;
export const ORDER_STATUSES = ['Pending', 'Shipped', 'Delivered', 'Cancelled'];
export const STATUS_TRANSITIONS = {
  Pending: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};
export const orderTotal = (order) =>
  order.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
export const money = (paise) => formatCurrency(paise / 100);
export const displayDate = (value) =>
  new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

export function periodOrders(orders, days, offset = 0) {
  const end = Date.parse(REFERENCE_DATE) + DAY_MS - offset * days * DAY_MS;
  const start = end - days * DAY_MS;
  return orders.filter(
    (o) => Date.parse(o.createdAt) >= start && Date.parse(o.createdAt) < end,
  );
}
export function metrics(orders) {
  const delivered = orders.filter((o) => o.status === 'Delivered');
  const revenue = delivered.reduce((sum, o) => sum + orderTotal(o), 0);
  return {
    revenue,
    orders: orders.length,
    aov: delivered.length ? Math.round(revenue / delivered.length) : 0,
  };
}
export function percentageChange(current, previous) {
  return previous === 0
    ? current === 0
      ? 0
      : null
    : ((current - previous) / previous) * 100;
}
export function calculateAnalytics(orders, days = 30) {
  const selected = periodOrders(orders, days);
  const current = metrics(selected);
  const previous = metrics(periodOrders(orders, days, 1));
  const timeline = Array.from({ length: days }, (_, index) => ({
    date: new Date(Date.parse(REFERENCE_DATE) - (days - 1 - index) * DAY_MS)
      .toISOString()
      .slice(0, 10),
    revenue: 0,
    orders: 0,
  }));
  const byDay = new Map(timeline.map((day) => [day.date, day]));
  const products = new Map();
  const categories = new Map();
  for (const order of selected) {
    const day = byDay.get(order.createdAt.slice(0, 10));
    day.orders++;
    if (order.status !== 'Delivered') continue;
    day.revenue += orderTotal(order);
    for (const item of order.items) {
      const key = item.productId + ':' + item.productName + ':' + item.category;
      const product = products.get(key) ?? {
        id: key,
        name: item.productName,
        category: item.category,
        units: 0,
        revenue: 0,
      };
      product.units += item.quantity;
      product.revenue += item.quantity * item.unitPrice;
      products.set(key, product);
      categories.set(
        item.category,
        (categories.get(item.category) ?? 0) + item.quantity * item.unitPrice,
      );
    }
  }
  return {
    days,
    referenceDate: REFERENCE_DATE,
    current,
    previous,
    changes: Object.fromEntries(
      Object.keys(current).map((key) => [
        key,
        percentageChange(current[key], previous[key]),
      ]),
    ),
    timeline,
    statuses: ORDER_STATUSES.map((name) => ({
      name,
      value: selected.filter((o) => o.status === name).length,
    })),
    categories: [...categories]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value),
    products: [...products.values()].sort(
      (a, b) => b.units - a.units || a.name.localeCompare(b.name),
    ),
    recentOrders: [...selected]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5),
  };
}
