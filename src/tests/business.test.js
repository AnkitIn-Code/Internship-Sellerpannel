import { describe, it, expect } from 'vitest';
import {
  calculateAnalytics,
  metrics,
  periodOrders,
  percentageChange,
  orderTotal,
} from '@/features/analytics/calculations';
import { loadRetailOrders, businessStore } from '@/mocks/businessStore';
import { mockProductStore } from '@/mocks/store';
import {
  DEFAULT_SETTINGS,
  saveSettings,
  readStoredSettings,
  validateSettings,
} from '@/features/settings/settingsStore';
import { getStockAvailability } from '@/utils/stock';
import { apiFetch } from '@/utils/apiClient';

const item = {
  productId: 'p1',
  productName: 'Test product',
  category: 'Books',
  quantity: 3,
  unitPrice: 101,
};
const makeOrder = (
  id,
  status,
  createdAt,
  customerId = 'c1',
  items = [item],
) => ({ id, status, createdAt, customerId, items });
const orders = [
  makeOrder('1', 'Delivered', '2011-12-06T23:59:59.000Z'),
  makeOrder('2', 'Delivered', '2011-11-30T00:00:00.000Z', 'c2', [
    { ...item, quantity: 1, unitPrice: 200 },
  ]),
  makeOrder('3', 'Pending', '2011-12-03T12:00:00.000Z'),
  makeOrder('4', 'Cancelled', '2011-12-04T12:00:00.000Z', 'c3'),
  makeOrder('5', 'Delivered', '2011-11-29T23:59:59.000Z', 'c1', [
    { ...item, quantity: 1, unitPrice: 100 },
  ]),
];
describe('business metric definitions', () => {
  it('uses delivered revenue and AOV while counting all order statuses', () => {
    expect(metrics(orders.slice(0, 4))).toEqual({
      revenue: 503,
      aov: 252,
      orders: 4,
    });
    expect(orderTotal(orders[0])).toBe(303);
  });
  it('uses inclusive UTC start and exclusive end and the preceding equivalent period', () => {
    expect(periodOrders(orders, 7).map((o) => o.id)).toEqual([
      '1',
      '2',
      '3',
      '4',
    ]);
    expect(periodOrders(orders, 7, 1).map((o) => o.id)).toEqual(['5']);
    expect(
      periodOrders(
        [...orders, makeOrder('future', 'Delivered', '2011-12-07T00:00:00Z')],
        7,
      ),
    ).toHaveLength(4);
  });
  it('derives daily totals, category revenue and product units from delivered snapshots', () => {
    const result = calculateAnalytics(orders, 7);
    expect(result.timeline).toHaveLength(7);
    expect(result.timeline.reduce((sum, d) => sum + d.revenue, 0)).toBe(503);
    expect(result.timeline.reduce((sum, d) => sum + d.orders, 0)).toBe(4);
    expect(result.categories).toEqual([{ name: 'Books', value: 503 }]);
    expect(result.products[0]).toMatchObject({ units: 4, revenue: 503 });
    expect(result.previous.revenue).toBe(100);
    expect(result.changes.revenue).toBeCloseTo(403);
  });
  it('handles zero denominators, empty periods and negative growth', () => {
    expect(metrics([])).toEqual({
      revenue: 0,
      aov: 0,
      orders: 0,
    });
    expect(percentageChange(100, 0)).toBeNull();
    expect(percentageChange(0, 0)).toBe(0);
    expect(percentageChange(50, 100)).toBe(-50);
    expect(calculateAnalytics([], 90).timeline).toHaveLength(90);
    expect(calculateAnalytics([], 7).statuses.every((s) => s.value === 0)).toBe(
      true,
    );
  });
});
describe('deterministic data and API transitions', () => {
  it('loads an independent real-record sample with modest INR prices and valid relationships', () => {
    const orders = loadRetailOrders();
    expect(orders).toHaveLength(57);
    expect(new Set(orders.map((order) => order.id)).size).toBe(57);
    expect(
      orders.every((order) =>
        order.items.every(
          (item) =>
            item.quantity >= 1 &&
            item.quantity <= 3 &&
            item.unitPrice >= 5000 &&
            item.unitPrice <= 50000,
        ),
      ),
    ).toBe(true);
    mockProductStore.reset({ latencyMs: 0 });
    expect(mockProductStore.getInventorySummary().totalProducts).toBe(75);
    expect(
      orders.every((order) =>
        order.items.every((item) =>
          mockProductStore.getProductById(item.productId),
        ),
      ),
    ).toBe(true);
    orders[0].status = 'Cancelled';
    expect(loadRetailOrders()[0].status).not.toBe('Cancelled');
  });
  it('validates transitions in the API and updates analytics without changing product stock', async () => {
    const pending = businessStore.listOrders({ status: 'Pending' }).data[0];
    const before = businessStore.analytics(30).current;
    const inventory = mockProductStore.getInventorySummary();
    await expect(
      apiFetch('/api/orders/' + pending.id + '/status', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Delivered' }),
      }),
    ).rejects.toMatchObject({ status: 409 });
    const shipped = await apiFetch('/api/orders/' + pending.id + '/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Shipped' }),
    });
    expect(shipped.data.status).toBe('Shipped');
    const delivered = await apiFetch('/api/orders/' + pending.id + '/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Delivered' }),
    });
    expect(delivered.data.status).toBe('Delivered');
    expect(businessStore.analytics(30).current.revenue).toBe(
      before.revenue + pending.total,
    );
    expect(mockProductStore.getInventorySummary()).toEqual(inventory);
    await expect(
      apiFetch('/api/orders/' + pending.id + '/status', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Cancelled' }),
      }),
    ).rejects.toMatchObject({ status: 409 });
  });
  it('allows Pending cancellation but treats Cancelled as terminal', () => {
    const pending = businessStore.listOrders({ status: 'Pending' }).data[0];
    expect(businessStore.updateStatus(pending.id, 'Cancelled').status).toBe(
      'Cancelled',
    );
    expect(() => businessStore.updateStatus(pending.id, 'Shipped')).toThrow();
  });
  it('keeps historical item names and revenue after catalog edits and deletion', () => {
    const order = businessStore.listOrders({}).data[0];
    const snapshot = structuredClone(order.items);
    mockProductStore.reset({ latencyMs: 0 });
    const product = mockProductStore.getProductById(snapshot[0].productId);
    mockProductStore.updateProduct(product.id, {
      ...product,
      name: 'Changed',
      price: 999,
    });
    mockProductStore.deleteProduct(product.id);
    expect(businessStore.getOrder(order.id).items).toEqual(snapshot);
  });
  it('returns details, paginated searches and structured missing-record errors', async () => {
    const id = loadRetailOrders()[0].id;
    const list = await apiFetch('/api/orders?search=' + id);
    expect(list.meta.totalItems).toBe(1);
    expect(list.data[0].id).toBe(id);
    expect(
      (await apiFetch('/api/orders/' + id)).data.items.length,
    ).toBeGreaterThan(0);
    await expect(apiFetch('/api/orders/missing')).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      apiFetch('/api/analytics/overview?days=8'),
    ).rejects.toMatchObject({ status: 400 });
  });
});
describe('settings and inventory consistency', () => {
  it('persists validated preferences and rejects invalid thresholds', () => {
    saveSettings({
      ...DEFAULT_SETTINGS,
      storeName: 'My demo',
      lowStockThreshold: 20,
      pageSize: 50,
    });
    expect(readStoredSettings()).toMatchObject({
      storeName: 'My demo',
      lowStockThreshold: 20,
      pageSize: 50,
    });
    expect(() =>
      validateSettings({ ...DEFAULT_SETTINGS, lowStockThreshold: -1 }),
    ).toThrow();
    expect(() =>
      validateSettings({ ...DEFAULT_SETTINGS, lowStockThreshold: 2.5 }),
    ).toThrow();
    expect(() =>
      validateSettings({ ...DEFAULT_SETTINGS, storeEmail: 'bad' }),
    ).toThrow();
  });
  it('updates cached stock classifications, summaries, filters and retail values', () => {
    const p = mockProductStore.listProducts({}).data[0];
    mockProductStore.updateProduct(p.id, { ...p, stock: 15 });
    mockProductStore.getInventorySummary(); // populate the cache with old threshold
    saveSettings({ ...DEFAULT_SETTINGS, lowStockThreshold: 20 });
    expect(getStockAvailability(15)).toBe('low_stock');
    expect(getStockAvailability(0)).toBe('out_of_stock');
    const matching = mockProductStore.listProducts({
      stockStatus: 'low_stock',
      pageSize: 100,
    });
    expect(matching.data.some((row) => row.id === p.id)).toBe(true);
    const all = mockProductStore.listProducts({ pageSize: 100 }).data;
    const summary = mockProductStore.getInventorySummary();
    expect(summary.lowStockProducts).toBe(
      all.filter((p) => p.stock > 0 && p.stock <= 20).length,
    );
    expect(summary.totalUnits).toBe(all.reduce((s, p) => s + p.stock, 0));
    expect(summary.retailValue).toBe(
      all.reduce((s, p) => s + Math.round(p.price * 100) * p.stock, 0),
    );
  });
  it('rejects fractional and negative stock at the existing product API', async () => {
    const p = mockProductStore.listProducts({}).data[0];
    for (const stock of [-1, 1.5])
      await expect(
        apiFetch('/api/products/' + p.id, {
          method: 'PATCH',
          body: JSON.stringify({ ...p, stock }),
        }),
      ).rejects.toMatchObject({ status: 400 });
  });
});
