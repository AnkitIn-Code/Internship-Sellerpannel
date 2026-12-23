export class ApiError extends Error {
  constructor(message, status, code, field) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

export async function apiFetch(input, init) {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response;
  try {
    response = await fetch(input, {
      ...init,
      headers,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(
      error instanceof Error && error.message
        ? `Network request failed: ${error.message}`
        : 'Network request failed. Check your connection and try again.',
      0,
      'NETWORK_ERROR',
    );
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const errorPayload = payload ?? {};
    throw new ApiError(
      errorPayload.message ?? `Request failed with status ${response.status}.`,
      response.status,
      errorPayload.code,
      errorPayload.field,
    );
  }

  if (!isJson || payload === null) {
    throw new ApiError(
      'Received an invalid API response. Mock Service Worker may still be initializing — please try again.',
      response.status || 503,
      'INVALID_API_RESPONSE',
    );
  }

  return payload;
}
