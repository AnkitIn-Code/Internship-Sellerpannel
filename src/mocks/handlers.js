import { delay, http, HttpResponse } from 'msw';
import {
  mockProductStore,
  StoreConflictError,
  StoreNotFoundError,
} from './store';
import { PUBLICATION_STATUSES } from '@/features/products/types/product';

async function getProductFormSchema() {
  const { productFormSchema } = await import(
    '@/features/products/schemas/productSchema'
  );
  return productFormSchema;
}

async function applySimulatedControls(request) {
  const headerDelay = request.headers.get('x-mock-delay');
  const parsedDelay = headerDelay ? Number(headerDelay) : NaN;
  const delayMs =
    Number.isFinite(parsedDelay) && parsedDelay >= 0
      ? parsedDelay
      : mockProductStore.getLatency();

  if (delayMs > 0) {
    await delay(delayMs);
  }

  const simulatedError = mockProductStore.getSimulatedError();
  if (simulatedError) {
    return HttpResponse.json(
      { message: simulatedError.message, code: 'SIMULATED_ERROR' },
      { status: simulatedError.status },
    );
  }

  if (request.headers.get('x-mock-error') === '500') {
    return HttpResponse.json(
      { message: 'Simulated server failure.', code: 'SIMULATED_ERROR' },
      { status: 500 },
    );
  }

  return null;
}


async function businessResponse(request, operation) {
  const error = await applySimulatedControls(request);
  if (error) return error;
  try {
    const { businessStore } = await import('./businessStore');
    return HttpResponse.json(await operation(businessStore));
  } catch (error) {
    return HttpResponse.json({ message: error.message, code: 'BUSINESS_API_ERROR' }, { status: error.status ?? 500 });
  }
}
const paramsOf = request => Object.fromEntries(new URL(request.url).searchParams);

export const handlers = [
  http.get('/api/orders', ({ request }) => businessResponse(request, store => store.listOrders(paramsOf(request)))),
  http.get('/api/orders/:id', ({ request, params }) => businessResponse(request, store => ({ data: store.getOrder(String(params.id)) }))),
  http.patch('/api/orders/:id/status', ({ request, params }) => businessResponse(request, async store => {
    const body = await request.json().catch(() => null);
    return { data: store.updateStatus(String(params.id), body?.status) };
  })),
  http.get('/api/analytics/overview', ({ request }) => businessResponse(request, store => store.analytics(Number(paramsOf(request).days ?? 30)))),
  http.get('/api/analytics/sales', ({ request }) => businessResponse(request, store => store.analytics(Number(paramsOf(request).days ?? 30)))),

  http.get('/api/inventory/summary', async ({ request }) => {
    const errorResponse = await applySimulatedControls(request);
    if (errorResponse) {
      return errorResponse;
    }

    return HttpResponse.json(mockProductStore.getInventorySummary());
  }),

  http.get('/api/products', async ({ request }) => {
    const errorResponse = await applySimulatedControls(request);
    if (errorResponse) {
      return errorResponse;
    }

    const url = new URL(request.url);
    const search = url.searchParams.get('search') ?? '';
    const category = url.searchParams.get('category') ?? '';
    const status = url.searchParams.get('status') ?? '';
    const stockStatus = url.searchParams.get('stockStatus') ?? '';
    const sortBy = url.searchParams.get('sortBy') ?? 'createdAt';
    const sortOrder = url.searchParams.get('sortOrder') ?? 'desc';
    const page = Number(url.searchParams.get('page') ?? '1');
    const pageSize = Number(url.searchParams.get('pageSize') ?? '25');

    const result = mockProductStore.listProducts({
      search,
      category,
      status,
      stockStatus,
      sortBy,
      sortOrder,
      page: Number.isFinite(page) ? page : 1,
      pageSize,
    });

    return HttpResponse.json(result);
  }),

  http.get('/api/products/:id', async ({ params, request }) => {
    const errorResponse = await applySimulatedControls(request);
    if (errorResponse) {
      return errorResponse;
    }

    try {
      const product = mockProductStore.getProductById(String(params.id));
      return HttpResponse.json({ data: product });
    } catch (error) {
      if (error instanceof StoreNotFoundError) {
        return HttpResponse.json(
          { message: error.message, code: error.code },
          { status: 404 },
        );
      }
      return HttpResponse.json(
        { message: 'Failed to retrieve product.' },
        { status: 500 },
      );
    }
  }),

  http.post('/api/products', async ({ request }) => {
    const errorResponse = await applySimulatedControls(request);
    if (errorResponse) {
      return errorResponse;
    }

    const rawBody = await request.json().catch(() => null);
    const productFormSchema = await getProductFormSchema();
    const parsed = productFormSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return HttpResponse.json(
        {
          message: firstIssue?.message ?? 'Invalid product payload.',
          code: 'VALIDATION_ERROR',
          field: firstIssue?.path[0]?.toString(),
        },
        { status: 400 },
      );
    }

    try {
      const created = mockProductStore.createProduct(parsed.data);
      return HttpResponse.json({ data: created }, { status: 201 });
    } catch (error) {
      if (error instanceof StoreConflictError) {
        return HttpResponse.json(
          { message: error.message, code: error.code, field: error.field },
          { status: 409 },
        );
      }
      return HttpResponse.json(
        { message: 'Failed to create product.' },
        { status: 500 },
      );
    }
  }),

  // Registered before /api/products/:id so "bulk" is matched explicitly.
  http.patch('/api/products/bulk', async ({ request }) => {
    const errorResponse = await applySimulatedControls(request);
    if (errorResponse) {
      return errorResponse;
    }

    const body = await request.json().catch(() => null);

    if (
      !body ||
      !Array.isArray(body.ids) ||
      body.ids.length === 0 ||
      !body.ids.every((id) => typeof id === 'string' && id.length > 0) ||
      typeof body.status !== 'string' ||
      !PUBLICATION_STATUSES.includes(body.status)
    ) {
      return HttpResponse.json(
        {
          message: 'Provide at least one product ID and a valid status.',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 },
      );
    }

    const result = mockProductStore.bulkUpdateStatus(body.ids, body.status);

    return HttpResponse.json({ data: result });
  }),

  http.patch('/api/products/:id', async ({ params, request }) => {
    const errorResponse = await applySimulatedControls(request);
    if (errorResponse) {
      return errorResponse;
    }

    const rawBody = await request.json().catch(() => null);
    const productFormSchema = await getProductFormSchema();
    const parsed = productFormSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return HttpResponse.json(
        {
          message: firstIssue?.message ?? 'Invalid product payload.',
          code: 'VALIDATION_ERROR',
          field: firstIssue?.path[0]?.toString(),
        },
        { status: 400 },
      );
    }

    try {
      const updated = mockProductStore.updateProduct(
        String(params.id),
        parsed.data,
      );
      return HttpResponse.json({ data: updated });
    } catch (error) {
      if (error instanceof StoreNotFoundError) {
        return HttpResponse.json(
          { message: error.message, code: error.code },
          { status: 404 },
        );
      }
      if (error instanceof StoreConflictError) {
        return HttpResponse.json(
          { message: error.message, code: error.code, field: error.field },
          { status: 409 },
        );
      }
      return HttpResponse.json(
        { message: 'Failed to update product.' },
        { status: 500 },
      );
    }
  }),

  http.delete('/api/products/:id', async ({ params, request }) => {
    const errorResponse = await applySimulatedControls(request);
    if (errorResponse) {
      return errorResponse;
    }

    try {
      const id = String(params.id);
      mockProductStore.deleteProduct(id);
      return HttpResponse.json({ data: { id } });
    } catch (error) {
      if (error instanceof StoreNotFoundError) {
        return HttpResponse.json(
          { message: error.message, code: error.code },
          { status: 404 },
        );
      }
      return HttpResponse.json(
        { message: 'Failed to delete product.' },
        { status: 500 },
      );
    }
  }),
];
