import { businessStore } from '@/mocks/businessStore';
import { resetSettings } from '@/features/settings/settingsStore';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import { server } from './server';
import { mockProductStore } from '@/mocks/store';

if (typeof URL.createObjectURL !== 'function') {
  URL.createObjectURL = vi.fn(() => 'blob:mock-object-url');
}
if (typeof URL.revokeObjectURL !== 'function') {
  URL.revokeObjectURL = vi.fn();
}

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
let restoreFetch = null;

beforeAll(() => {
  mockProductStore.reset({ count: 35, seed: 42026, latencyMs: 0 });
  server.listen({ onUnhandledRequest: 'error' });

  // Bridge jsdom's AbortSignal with Node's undici Request/fetch after MSW patches fetch.
  const mswFetch = globalThis.fetch;
  const bridgedFetch = (input, init) => {
    if (!init?.signal) {
      return mswFetch(input, init);
    }
    const { signal, ...rest } = init;
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
        return;
      }
      const onAbort = () => {
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      };
      signal.addEventListener('abort', onAbort, { once: true });
      mswFetch(input, rest).then(
        (response) => {
          signal.removeEventListener('abort', onAbort);
          resolve(response);
        },
        (error) => {
          signal.removeEventListener('abort', onAbort);
          reject(error);
        },
      );
    });
  };

  globalThis.fetch = bridgedFetch;
  window.fetch = bridgedFetch;
  restoreFetch = () => {
    globalThis.fetch = mswFetch;
    window.fetch = mswFetch;
  };
});

afterEach(() => {
  cleanup();
  resetSettings();
  businessStore.reset();
  server.resetHandlers();
  mockProductStore.reset({ count: 35, seed: 42026, latencyMs: 0 });
});

afterAll(() => {
  restoreFetch?.();
  server.close();
});
