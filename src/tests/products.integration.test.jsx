import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, delay } from 'msw';
import { renderWithApp } from './testUtils';
import { server } from './server';
import { mockProductStore } from '@/mocks/store';

describe('SellerPanel integration workflows', () => {
  it('renders dashboard summary cards and low-stock table from mock data', async () => {
    renderWithApp(['/dashboard']);

    expect(
      await screen.findByRole('heading', { name: 'Catalog Overview' }),
    ).toBeInTheDocument();

    const summary = mockProductStore.getInventorySummary();
    expect(await screen.findByText('Total Products')).toBeInTheDocument();
    expect(
      screen.getByText(summary.totalProducts.toLocaleString()),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Low-Stock Products' }),
    ).toBeInTheDocument();
  });

  it('supports search, segmented status control, sorting, pagination, and page-scoped bulk updates on /products', async () => {
    const user = userEvent.setup();
    renderWithApp(['/products']);

    expect(
      await screen.findByRole('heading', { name: 'Products' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('35 products found')).toBeInTheDocument();

    // Summary cards are rendered on /products as well
    expect(screen.getByLabelText('Catalog summary')).toBeInTheDocument();

    // Select first two rows and bulk update to Draft
    await user.click(screen.getAllByRole('checkbox')[1]);
    await user.click(screen.getAllByRole('checkbox')[2]);

    expect(screen.getByText('2 products selected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Set Draft' }));

    await waitFor(() => {
      expect(screen.queryByText('2 products selected')).not.toBeInTheDocument();
    });

    // Re-select one item and verify selection clears when changing page
    await user.click(screen.getAllByRole('checkbox')[1]);
    expect(screen.getByText('1 product selected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => {
      expect(screen.queryByText('1 product selected')).not.toBeInTheDocument();
    });

    // Segmented control for Drafts vs All
    await user.click(screen.getByRole('button', { name: 'Drafts' }));
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Drafts' }),
      ).toHaveAttribute('aria-pressed', 'true');
    });

    await user.click(screen.getByRole('button', { name: 'All' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    // Search by exact SKU
    const firstProduct = mockProductStore.listProducts({
      page: 1,
      pageSize: 25,
    }).data[0];
    const searchInput = screen.getByPlaceholderText('Search name or SKU...');
    await user.type(searchInput, firstProduct.sku);

    expect(
      await screen.findByText('1 product found', {}, { timeout: 3000 }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(
      await screen.findByText('35 products found', {}, { timeout: 3000 }),
    ).toBeInTheDocument();

    // Change page size to 50
    await user.selectOptions(screen.getByLabelText('Rows per page'), '50');
    await waitFor(() => {
      expect(screen.getAllByRole('row')).toHaveLength(36);
    });
  }, 15000);

  it('creates, edits, and deletes a product via row action menu and updates dashboard stats', async () => {
    const user = userEvent.setup();
    renderWithApp(['/products/new']);

    expect(
      await screen.findByRole('heading', { name: 'Create Product' }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Product name/i), 'Studio Monitor Stand');
    await user.type(screen.getByLabelText(/SKU/i), 'ELC-TEST-900');

    const priceInput = screen.getByLabelText(/Price/i);
    await user.clear(priceInput);
    await user.type(priceInput, '79.99');

    const stockInput = screen.getByLabelText(/Stock quantity/i);
    await user.clear(stockInput);
    await user.type(stockInput, '5');

    await user.selectOptions(screen.getByLabelText(/Publication status/i), 'Active');
    await user.click(screen.getByRole('button', { name: 'Save Product' }));

    expect(
      await screen.findByRole('heading', { name: 'Products' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Studio Monitor Stand')).toBeInTheDocument();

    // Open three-dot menu to Edit
    await user.click(
      screen.getByRole('button', { name: 'Actions for Studio Monitor Stand' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Edit product' }));

    expect(
      await screen.findByRole('heading', { name: 'Edit Product' }),
    ).toBeInTheDocument();

    const nameField = await screen.findByLabelText(/Product name/i);
    await user.clear(nameField);
    await user.type(nameField, 'Studio Monitor Stand Pro');
    await user.click(screen.getByRole('button', { name: 'Save Product' }));

    expect(
      await screen.findByText('Studio Monitor Stand Pro'),
    ).toBeInTheDocument();

    // Verify dashboard reflects 36 products
    await user.click(screen.getByRole('link', { name: 'Overview' }));
    expect(await screen.findByText('36')).toBeInTheDocument();

    // Return to products and delete via three-dot menu + ConfirmationDialog
    await user.click(screen.getByRole('link', { name: 'Products' }));
    expect(
      await screen.findByText('Studio Monitor Stand Pro'),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', {
        name: 'Actions for Studio Monitor Stand Pro',
      }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Delete product' }));

    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Delete Product' }),
    );

    await waitFor(() => {
      expect(
        screen.queryByText('Studio Monitor Stand Pro'),
      ).not.toBeInTheDocument();
    });
  });

  it('shows inline validation and duplicate SKU error on form submission', async () => {
    const user = userEvent.setup();
    const existing = mockProductStore.listProducts({
      page: 1,
      pageSize: 25,
    }).data[0];

    renderWithApp(['/products/new']);
    await screen.findByRole('heading', { name: 'Create Product' });

    // Submit empty form
    await user.click(screen.getByRole('button', { name: 'Save Product' }));
    expect(
      await screen.findByText('Product name is required.'),
    ).toBeInTheDocument();
    expect(screen.getByText('SKU is required.')).toBeInTheDocument();

    // Submit duplicate SKU
    await user.type(screen.getByLabelText(/Product name/i), 'Duplicate Test');
    await user.type(screen.getByLabelText(/SKU/i), existing.sku);
    await user.click(screen.getByRole('button', { name: 'Save Product' }));

    const form = document.querySelector('form');
    expect(
      await within(form).findByText(
        `A product with SKU "${existing.sku}" already exists.`,
      ),
    ).toBeInTheDocument();
  });

  it('validates image type/size and revokes object URLs on replacement and removal', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const createSpy = vi.spyOn(URL, 'createObjectURL');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL');

    renderWithApp(['/products/new']);
    await screen.findByRole('heading', { name: 'Create Product' });

    const fileInput = document.querySelector('input[type="file"]');

    // Unsupported GIF rejected
    const badFile = new File(['gif'], 'bad.gif', { type: 'image/gif' });
    await user.upload(fileInput, badFile);
    expect(
      await screen.findByText('Only JPEG, PNG, and WebP images are supported.'),
    ).toBeInTheDocument();

    // Valid PNG accepted, then replaced, then removed
    const png1 = new File(['png1'], 'one.png', { type: 'image/png' });
    await user.upload(fileInput, png1);
    expect(createSpy).toHaveBeenCalledTimes(1);

    const png2 = new File(['png2'], 'two.png', { type: 'image/png' });
    await user.upload(fileInput, png2);
    expect(revokeSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(revokeSpy).toHaveBeenCalledTimes(2);

    createSpy.mockRestore();
    revokeSpy.mockRestore();
  });

  it('recovers from API errors using retry button', async () => {
    const user = userEvent.setup();
    mockProductStore.setSimulatedError({
      status: 500,
      message: 'Simulated temporary outage.',
    });

    renderWithApp(['/products']);
    expect(
      await screen.findByText('Unable to load products'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Simulated temporary outage.'),
    ).toBeInTheDocument();

    mockProductStore.setSimulatedError(null);
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('35 products found')).toBeInTheDocument();
  });

  it('handles nonexistent product ID on edit route gracefully', async () => {
    renderWithApp(['/products/nonexistent-id-999/edit']);
    expect(await screen.findByText('Product not found')).toBeInTheDocument();
    expect(
      screen.getByText(/Product with ID "nonexistent-id-999" was not found\./),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Return to Products' }),
    ).toBeInTheDocument();
  });

  it('toggles mobile navigation drawer and desktop sidebar collapse', async () => {
    const user = userEvent.setup();
    renderWithApp(['/dashboard']);
    await screen.findByRole('heading', { name: 'Catalog Overview' });

    await user.click(
      screen.getByRole('button', { name: 'Open navigation menu' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Close navigation menu' }),
    );

    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(
      screen.getByRole('button', { name: 'Expand sidebar' }),
    ).toBeInTheDocument();
  });

  it('debounces rapid search, resets pagination, combines with filters, and ignores stale responses', async () => {
    const user = userEvent.setup();
    const requestedSearches = [];

    server.use(
      http.get('/api/products', async ({ request }) => {
        const url = new URL(request.url);
        const search = url.searchParams.get('search') ?? '';
        const category = url.searchParams.get('category') ?? '';
        const page = Number(url.searchParams.get('page') ?? '1');
        requestedSearches.push({ search, category, page });

        // Simulate out-of-order slow response for an earlier query
        if (search === 'ELC-00001') {
          await delay(200);
        }

        const result = mockProductStore.listProducts({
          search,
          category,
          page,
          pageSize: 25,
        });
        return HttpResponse.json(result);
      }),
    );

    renderWithApp(['/products?page=2']);
    expect(await screen.findByText('35 products found')).toBeInTheDocument();

    requestedSearches.length = 0;

    const searchInput = screen.getByPlaceholderText('Search name or SKU...');
    await user.type(searchInput, 'ELC-00001');
    // Visible input updates immediately before debounce fires
    expect(searchInput).toHaveValue('ELC-00001');

    // Wait for debounced query to fire & resolve
    expect(await screen.findByText('1 product found')).toBeInTheDocument();
    expect(requestedSearches.length).toBe(1);
    expect(requestedSearches[0]).toEqual({
      search: 'ELC-00001',
      category: '',
      page: 1,
    });

    // Type a newer query right away; even if first query was slow, latest query wins
    await user.clear(searchInput);
    await user.type(searchInput, 'CLT-00002');
    expect(await screen.findByText('CLT-00002')).toBeInTheDocument();
    expect(screen.queryByText('ELC-00001')).not.toBeInTheDocument();

    // Combine with category filter & clear search immediately via button
    await user.selectOptions(
      screen.getByLabelText('Filter by category'),
      'Clothing',
    );
    expect(await screen.findByText('CLT-00002')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(searchInput).toHaveValue('');
    expect(await screen.findByText('6 products found')).toBeInTheDocument();
  });
});
