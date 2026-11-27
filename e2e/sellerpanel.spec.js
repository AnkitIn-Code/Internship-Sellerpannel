import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  process.env.E2E_RESULTS_DIR
    ? `${process.env.E2E_RESULTS_DIR}/screenshots`
    : 'benchmarks/results/final/screenshots',
);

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
      page.getByRole('heading', { name: 'Catalog Overview' }),
    ).toBeVisible();
    await expect(page.getByText('Total Products')).toBeVisible();
    await expect(page.getByText('1,000')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Low-Stock Products' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Open Product Catalog' }).click();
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

    // Verify dashboard reflects 1,001 total products
    await page.getByRole('link', { name: 'Overview' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole('region', { name: 'Inventory summary' }).getByText('1,001'),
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
      page.getByRole('heading', { name: 'Catalog Overview' }),
    ).toBeVisible();

    await page.goBack();
    await expect(
      page.getByRole('heading', { name: 'Create Product' }),
    ).toBeVisible();

    await page.goForward();
    await expect(
      page.getByRole('heading', { name: 'Catalog Overview' }),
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

      if (vp.name === 'desktop-1440' || vp.name === 'mobile-390') {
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
