import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const dir = path.resolve(
  process.env.E2E_RESULTS_DIR || 'benchmarks/results/seller-simplified',
  'screenshots',
);
const api = (page, url) =>
  page.evaluate(async (url) => (await fetch(url)).json(), url);
async function ready(page, url) {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
}
const inr = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(
    value / 100,
  );

test('one Overview uses real sample records, INR and working date filters', async ({
  page,
}) => {
  await ready(page, '/dashboard');
  await expect(page.getByRole('tab')).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Customers', exact: true }),
  ).toHaveCount(0);
  const inventory = await api(page, '/api/inventory/summary');
  expect(inventory.totalProducts).toBe(75);
  for (const days of [7, 30, 90]) {
    await page.getByLabel('Date range').selectOption(String(days));
    const data = await api(page, '/api/analytics/overview?days=' + days);
    const region = page.getByRole('region', { name: 'Business summary' });
    await expect(
      region.getByText(inr(data.current.revenue), { exact: true }),
    ).toBeVisible();
    await expect(region.getByText('75', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Recent orders' }).locator('tbody tr'),
    ).toHaveCount(Math.min(5, data.current.orders));
  }
  await expect(
    page.getByRole('link', { name: 'About this dataset' }),
  ).toHaveAttribute('href', '/data-source.html');
  await page.goto('/customers');
  await expect(page).toHaveURL(/dashboard$/);
  await page.goto('/analytics');
  await expect(page).toHaveURL(/dashboard$/);
});

test('order details, status transitions, and overview revenue stay consistent', async ({
  page,
}) => {
  await ready(page, '/dashboard');
  const before = await api(page, '/api/analytics/overview?days=30');
  await page.getByRole('link', { name: 'Orders', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Order status', exact: true })
    .selectOption('Pending');
  await expect(
    page.locator('tbody tr').first().getByText('Pending', { exact: true }),
  ).toBeVisible();
  const pending = (await api(page, '/api/orders?status=Pending')).data[0];
  await page.getByLabel('Search orders').fill(pending.id);
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page
    .getByRole('button', { name: 'View ' + pending.id, exact: true })
    .click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(pending.buyer)).toBeVisible();
  await expect(
    dialog.getByText('Order total: ' + inr(pending.total)),
  ).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Mark Delivered' }),
  ).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Mark Shipped' }).click();
  await dialog.getByRole('button', { name: 'Mark Delivered' }).click();
  await expect(
    dialog.getByText('This order is in a terminal state.'),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(
    page
      .getByRole('region', { name: 'Business summary' })
      .getByText(inr(before.current.revenue + pending.total), { exact: true }),
  ).toBeVisible();
});

test('stock adjustment validates input and refreshes Products and Overview', async ({
  page,
}) => {
  await ready(page, '/inventory');
  const products = await api(page, '/api/products?sortBy=stock&sortOrder=asc');
  const p = products.data[0];
  const before = await api(page, '/api/inventory/summary');
  await page
    .getByRole('button', { name: 'Adjust stock for ' + p.sku, exact: true })
    .click();
  await page.getByLabel('Available quantity').fill('-1');
  await page.getByRole('button', { name: 'Save stock' }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'Enter a whole number between 0 and 1,000,000.',
  );
  await page.getByLabel('Available quantity').fill('15');
  await page.getByRole('button', { name: 'Save stock' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('link', { name: 'Products', exact: true }).click();
  await page.getByPlaceholder('Search name or SKU...').fill(p.sku);
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(
    page.locator('tbody tr').getByText('15', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(
    page.locator('tbody tr').getByText('15', { exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  const after = await api(page, '/api/inventory/summary');
  expect(after.totalUnits).toBe(before.totalUnits - p.stock + 15);
  await expect(
    page.getByRole('link', {
      name: after.lowStockProducts + ' low-stock products',
      exact: true,
    }),
  ).toBeVisible();
});

test('settings persist, update stock thresholds and page sizes, and reset', async ({
  page,
}) => {
  await ready(page, '/settings');
  await page.getByLabel('Store name', { exact: true }).fill('Studio demo');
  await page.getByLabel('Low-stock threshold', { exact: true }).fill('20');
  await page.getByLabel('Default product table page size').selectOption('50');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByRole('status')).toHaveText('Settings saved.');
  await expect(
    page.getByRole('complementary').getByText('Studio demo'),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByLabel('Low-stock threshold', { exact: true }),
  ).toHaveValue('20');
  await page.getByRole('link', { name: 'Products', exact: true }).click();
  await expect(page.getByLabel('Rows per page')).toHaveValue('50');
  await expect(page.locator('tbody tr')).toHaveCount(50);
  const low = await api(
    page,
    '/api/products?stockStatus=low_stock&pageSize=100',
  );
  expect(low.data.every((p) => p.stock > 0 && p.stock <= 20)).toBe(true);
  const all = await api(
    page,
    '/api/products?pageSize=100&sortBy=stock&sortOrder=asc&page=2',
  );
  expect(all.data.some((p) => p.stock > 0)).toBe(true);
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Reset to Defaults' }).click();
  await expect(
    page.getByLabel('Low-stock threshold', { exact: true }),
  ).toHaveValue('10');
  await page.getByRole('link', { name: 'Products', exact: true }).click();
  await expect(page.getByLabel('Rows per page')).toHaveValue('25');
});

test('all five pages in a connected frame remain responsive with stationary desktop navigation', async ({
  page,
}) => {
  test.setTimeout(90000);
  fs.mkdirSync(dir, { recursive: true });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const width of [1440, 1280, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [route, name] of [
      ['dashboard', 'Business Overview'],
      ['products', 'Products'],
      ['orders', 'Orders'],
      ['inventory', 'Inventory'],
      ['settings', 'Settings'],
    ]) {
      await ready(page, '/' + route);
      await expect(
        page.getByRole('heading', { name, exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      expect(
        await page.evaluate(() => document.documentElement.scrollHeight),
      ).toBeLessThanOrEqual(900);
      if (width >= 1024) {
        const side = page.getByRole('complementary');
        const initial = await side.boundingBox();
        const header = await page.locator('header').boundingBox();
        expect(initial.y).toBe(9);
        expect(header.y).toBe(initial.y);
        expect(header.x).toBeCloseTo(initial.x + initial.width + 1, 0);
        expect(
          await side.evaluate((el) => el.scrollHeight <= el.clientHeight),
        ).toBe(true);
        await page.locator('main').evaluate((el) => {
          el.scrollTop = 200;
        });
        expect(await side.boundingBox()).toEqual(initial);
        await page.locator('main').evaluate((el) => {
          el.scrollTop = 0;
        });
      }
      if (width === 1440 || width === 390) {
        await page.screenshot({
          path: path.join(dir, route + '-' + width + '.png'),
        });
      }
    }
    if (width < 1024) {
      await page.getByRole('button', { name: 'Open navigation menu' }).click();
      const sidebar = page.getByRole('complementary');
      for (const name of [
        'Overview',
        'Products',
        'Orders',
        'Inventory',
        'Settings',
      ])
        await expect(
          sidebar.getByRole('link', { name, exact: true }),
        ).toBeInViewport();
      await page.keyboard.press('Escape');
    }
  }
  expect(errors).toEqual([]);
});

test('Products initial load does not fetch chart or business dataset chunks', async ({
  page,
}) => {
  const scripts = [];
  page.on('response', (res) => {
    if (res.url().includes('/assets/') && res.url().endsWith('.js'))
      scripts.push(res.url());
  });
  await ready(page, '/products');
  expect(
    scripts.some((url) => /DashboardPage|businessStore|calculations/.test(url)),
  ).toBe(false);
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(
    page.getByRole('region', { name: 'Business summary' }),
  ).toBeVisible();
  expect(scripts.some((url) => url.includes('DashboardPage'))).toBe(true);
  expect(scripts.some((url) => url.includes('businessStore'))).toBe(true);
});
