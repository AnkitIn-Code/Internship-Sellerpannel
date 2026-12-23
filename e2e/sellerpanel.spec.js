import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  process.env.E2E_RESULTS_DIR
    ? `${process.env.E2E_RESULTS_DIR}/screenshots`
    : 'benchmarks/results/final/screenshots',
);

// Keep the original engineering workloads on their explicit synthetic catalog.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sellerpanel_dataset_size', '1000'));
});
test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

async function waitForMockApiReady(page) {
  await page.waitForLoadState('networkidle');
}

test.describe('SellerPanel End-to-End Workflows', () => {
  test('dashboard loads catalog statistics and navigates to products', async ({
    page,
  }) => {
    await page.goto('/dashboard');
    await waitForMockApiReady(page);

    await expect(
      page.getByRole('heading', { name: 'Business Overview' }),
    ).toBeVisible();
    await expect(page.getByText('Total Products')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Business summary' }).getByText('1,000', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Inventory alerts' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Products', exact: true }).click();
    await expect(page).toHaveURL(/\/products$/);
    await expect(
      page.getByRole('heading', { name: 'Products' }),
    ).toBeVisible();
    await expect(page.getByText('1,000 products found')).toBeVisible();
  });

  test('creates, edits inventory, deletes a product, and updates dashboard stats', async ({
    page,
  }) => {
    await page.goto('/products/new');
    await waitForMockApiReady(page);

    await expect(
      page.getByRole('heading', { name: 'Create Product' }),
    ).toBeVisible();

    await page.getByLabel(/Product name/i).fill('MacOS Mechanical Keyboard');
    await page.getByLabel(/SKU/i).fill('ELC-E2E-001');
    await page.getByLabel(/Category/i).selectOption('Electronics');
    await page.getByLabel(/Price/i).fill('149.99');
    await page.getByLabel(/Stock quantity/i).fill('0');
    await page.getByLabel(/Publication status/i).selectOption('Active');

    await page.getByRole('button', { name: 'Save Product' }).click();

    await expect(page).toHaveURL(/\/products$/);
    await expect(
      page.locator('tbody').getByText('MacOS Mechanical Keyboard', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('1,001 products found')).toBeVisible();

    // Edit product stock from 0 (Out of Stock) to 5 (Low Stock)
    await page
      .getByRole('button', { name: 'Actions for MacOS Mechanical Keyboard' })
      .click();
    await page.getByRole('menuitem', { name: 'Edit product' }).click();

    await expect(
      page.getByRole('heading', { name: 'Edit Product' }),
    ).toBeVisible();
    await page.getByLabel(/Stock quantity/i).fill('5');
    await page.getByRole('button', { name: 'Save Product' }).click();

    await expect(page).toHaveURL(/\/products$/);
    await expect(
      page.locator('tbody').getByText('MacOS Mechanical Keyboard', { exact: true }),
    ).toBeVisible();
    await expect(
      page.locator('tbody tr').first().getByText('Low Stock'),
    ).toBeVisible();

    // Click the product row link to open its detail view page (image left, info right) and navigate to Edit
    await page
      .locator('tbody')
      .getByRole('link', { name: 'MacOS Mechanical Keyboard' })
      .click();
    await expect(page).toHaveURL(/\/products\/[^/]+$/);
    await expect(
      page.getByRole('heading', { name: 'MacOS Mechanical Keyboard' }),
    ).toBeVisible();
    const mediaBox = await page
      .getByRole('region', { name: 'Product media' })
      .boundingBox();
    const infoBox = await page
      .getByRole('region', { name: 'Product information' })
      .boundingBox();
    expect(mediaBox.x).toBeLessThan(infoBox.x);
    await page.getByRole('link', { name: 'Edit Product' }).click();
    await expect(page).toHaveURL(/\/products\/[^/]+\/edit$/);
    await expect(
      page.getByRole('heading', { name: 'Edit Product' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Back to Products' }).click();
    await expect(page).toHaveURL(/\/products$/);

    // Verify the current-inventory dashboard tab reflects 1,001 total products
    await page.getByRole('link', { name: 'Overview' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole('region', { name: 'Business summary' }).getByText('1,001'),
    ).toBeVisible();

    // Return to Products and delete
    await page.getByRole('link', { name: 'Products', exact: true }).click();
    await expect(page).toHaveURL(/\/products$/);
    await waitForMockApiReady(page);
    await page
      .getByRole('button', { name: 'Actions for MacOS Mechanical Keyboard' })
      .click();
    await page.getByRole('menuitem', { name: 'Delete product' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Delete Product' }).click();

    await expect(page.getByText('1,000 products found')).toBeVisible();
    await expect(
      page.locator('tbody').getByText('MacOS Mechanical Keyboard', { exact: true }),
    ).not.toBeVisible();
  });

  test('searches, filters, sorts, paginates, and performs bulk status update', async ({
    page,
  }) => {
    await page.goto('/products');
    await waitForMockApiReady(page);

    await expect(page.getByText('1,000 products found')).toBeVisible();

    // Filter by category and segmented status
    await page.getByLabel('Filter by category').selectOption('Electronics');
    await page.getByRole('button', { name: 'Drafts' }).click();
    await expect(page.locator('tbody tr').first()).toBeVisible();

    // Select first two visible rows and bulk update to Active
    const rowCheckboxes = page.locator('tbody input[type="checkbox"]');
    await rowCheckboxes.nth(0).check();
    await rowCheckboxes.nth(1).check();
    await expect(page.getByText('2 products selected')).toBeVisible();

    await page.getByRole('button', { name: 'Set Active' }).click();
    await expect(page.getByText('2 products selected')).not.toBeVisible();

    // Reset filters and search by SKU
    await page.getByRole('button', { name: 'Reset filters' }).click();
    await expect(page.getByText('1,000 products found')).toBeVisible();

    await page.getByPlaceholder('Search name or SKU...').fill('ELC-00001');
    await expect(page.getByText('1 product found')).toBeVisible();
    await expect(page.getByText('ELC-00001')).toBeVisible();

    // Verify URL sync preserves search query across route navigation & browser Back
    await page.getByRole('link', { name: 'Overview' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/products\?search=ELC-00001/);
    await expect(page.getByPlaceholder('Search name or SKU...')).toHaveValue(
      'ELC-00001',
    );
    await expect(page.getByText('1 product found')).toBeVisible();
  });

  test('supports direct navigation, refresh, and back/forward across lazy-loaded routes', async ({
    page,
  }) => {
    await page.goto('/products/new');
    await waitForMockApiReady(page);
    await expect(
      page.getByRole('heading', { name: 'Create Product' }),
    ).toBeVisible();

    await page.reload();
    await waitForMockApiReady(page);
    await expect(
      page.getByRole('heading', { name: 'Create Product' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Overview' }).click();
    await expect(
      page.getByRole('heading', { name: 'Business Overview' }),
    ).toBeVisible();

    await page.goBack();
    await expect(
      page.getByRole('heading', { name: 'Create Product' }),
    ).toBeVisible();

    await page.goForward();
    await expect(
      page.getByRole('heading', { name: 'Business Overview' }),
    ).toBeVisible();
  });

  test('verifies responsive layouts without horizontal page overflow and captures screenshots', async ({
    page,
  }) => {
    const viewports = [
      { name: 'desktop-1440', width: 1440, height: 900 },
      { name: 'laptop-1280', width: 1280, height: 800 },
      { name: 'tablet-1024', width: 1024, height: 768 },
      { name: 'tablet-768', width: 768, height: 1024 },
      { name: 'mobile-390', width: 390, height: 844 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/products');
      await waitForMockApiReady(page);
      await expect(page.getByText('1,000 products found')).toBeVisible();

      const overflowInfo = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        overflowInfo.scrollWidth,
        `Unexpected horizontal overflow at ${vp.name}`,
      ).toBeLessThanOrEqual(overflowInfo.clientWidth);

      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(vp.height);
      if (vp.width >= 1024) {
        const sidebar = page.getByRole('complementary');
        const before = await sidebar.boundingBox();
        await page.locator('main').evaluate(el => { el.scrollTop = 200; });
        expect(await sidebar.boundingBox()).toEqual(before);
        await page.locator('main').evaluate(el => { el.scrollTop = 0; });
      }
      {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `products-${vp.name}.png`),
          fullPage: false,
        });
      }
    }

    // Desktop screenshots of Overview, Create, and Edit routes
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/dashboard');
    await waitForMockApiReady(page);
    await expect(page.getByText('Total Products')).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'dashboard-desktop-1440.png'),
      fullPage: false,
    });

    await page.goto('/products/new');
    await waitForMockApiReady(page);
    await expect(
      page.getByRole('heading', { name: 'Create Product' }),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'create-product-desktop-1440.png'),
      fullPage: false,
    });

    await page.goto('/products/prod-00001/edit');
    await waitForMockApiReady(page);
    await expect(
      page.getByRole('heading', { name: 'Edit Product' }),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'edit-product-desktop-1440.png'),
      fullPage: false,
    });
  });
});

test('desktop sidebar collapses and workspace scrolls independently', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto('/products');
  await waitForMockApiReady(page);
  const sidebar = page.getByRole('complementary', { name: 'Primary navigation' });
  const main = page.locator('main');
  const initialSidebar = await sidebar.boundingBox();
  const initialHeader = await page.locator('header').boundingBox();
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(sidebar).toHaveCSS('width', '64px');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'products-collapsed.png') });
  await expect(sidebar.getByRole('link', { name: 'Products', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(sidebar).toHaveCSS('width', '220px');
  await main.evaluate(el => { el.scrollTop = 250; });
  await expect.poll(() => main.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  expect(await sidebar.boundingBox()).toEqual(initialSidebar);
  expect(await page.locator('header').boundingBox()).toEqual(initialHeader);
  expect(await page.evaluate(() => ({
    top: window.scrollY,
    overflow: document.documentElement.scrollHeight > innerHeight,
  }))).toEqual({ top: 0, overflow: false });
  expect(await sidebar.evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
});

test('row menus follow workspace scrolling and close when their trigger leaves it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto('/products');
  await waitForMockApiReady(page);
  const trigger = page.getByRole('button', { name: /^Actions for/ }).first();
  await trigger.click();
  const before = await page.getByRole('menu').boundingBox();
  await page.locator('main').evaluate(el => { el.scrollTop += 30; });
  await expect.poll(async () => (await page.getByRole('menu').boundingBox())?.y).toBeCloseTo(before.y - 30, 0);
  await page.locator('main').evaluate(el => { el.scrollTop = 600; });
  await expect(page.getByRole('menu')).toBeHidden();
});

test('mobile navigation, horizontal table scrolling, forms and short viewports remain accessible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/products');
  await waitForMockApiReady(page);
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await expect(page.getByRole('link', { name: 'Overview', exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-navigation.png') });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open navigation menu' })).toBeFocused();
  const tableScroll = page.locator('table').locator('..');
  await tableScroll.evaluate(el => { el.scrollLeft = el.scrollWidth; });
  expect(await tableScroll.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await page.getByRole('button', { name: /^Actions for/ }).first().click();
  await page.getByRole('menuitem', { name: 'Delete product' }).click();
  const dialog = await page.getByRole('dialog').boundingBox();
  expect(dialog.x).toBeGreaterThanOrEqual(0);
  expect(dialog.y + dialog.height).toBeLessThanOrEqual(844);
  await page.keyboard.press('Escape');
  await page.goto('/products/new');
  await waitForMockApiReady(page);
  await page.getByRole('button', { name: 'Save Product' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Save Product' })).toBeInViewport();
  await page.setViewportSize({ width: 1024, height: 200 });
  const sidebar = page.getByRole('complementary');
  await sidebar.getByRole('link', { name: 'Products', exact: true }).focus();
  await expect(sidebar.getByRole('link', { name: 'Products', exact: true })).toBeInViewport();
});
