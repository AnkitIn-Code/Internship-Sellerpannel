import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './styles/index.css';

const MOCK_WORKER_URL = '/mockServiceWorker.js';
const WORKER_START_TIMEOUT_MS = 4000;
const CONTROLLER_RECOVERY_KEY = 'sellerpanel_sw_recovery_at';

function withTimeout(promise, timeoutMs, label) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = window.setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms.`));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
    }
  });
}

async function getMockWorkerRegistrations() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return [];
  }

  const registrations = await navigator.serviceWorker
    .getRegistrations()
    .catch(() => []);
  const expectedPath = new URL(MOCK_WORKER_URL, window.location.origin).pathname;

  return registrations.filter((registration) => {
    const scriptUrl =
      registration.active?.scriptURL ||
      registration.waiting?.scriptURL ||
      registration.installing?.scriptURL;
    if (!scriptUrl) {
      return false;
    }
    try {
      return new URL(scriptUrl).pathname === expectedPath;
    } catch {
      return false;
    }
  });
}

async function cleanupMockRegistrations({ force = false } = {}) {
  const mockRegistrations = await getMockWorkerRegistrations();
  await Promise.all(
    mockRegistrations.map(async (registration) => {
      const hasHealthyActiveWorker =
        Boolean(registration.active) &&
        registration.active.state !== 'redundant';
      if (force || !hasHealthyActiveWorker) {
        await registration.unregister().catch(() => false);
      }
    }),
  );
}

async function startWorkerOnce(worker) {
  return withTimeout(
    worker.start({
      quiet: true,
      onUnhandledRequest: 'bypass',
      serviceWorker: {
        url: MOCK_WORKER_URL,
      },
    }),
    WORKER_START_TIMEOUT_MS,
    'Mock Service Worker startup',
  );
}

async function enableMockApi() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  // After a hard refresh or Lighthouse audit, an existing SW may lack a page controller.
  // Clear unhealthy workers upfront; if a healthy registration lacks a controller after a
  // recent reload attempt, reset it cleanly to break potential MSW reload loops.
  const existing = await getMockWorkerRegistrations();
  let recentRecovery = false;
  try {
    const rawTs = window.sessionStorage.getItem(CONTROLLER_RECOVERY_KEY);
    recentRecovery = Boolean(rawTs && Date.now() - Number(rawTs) < 5000);
  } catch {
    recentRecovery = false;
  }

  if (existing.length > 0 && !navigator.serviceWorker.controller) {
    try {
      window.sessionStorage.setItem(
        CONTROLLER_RECOVERY_KEY,
        String(Date.now()),
      );
    } catch {
      // Ignore storage errors in restricted environments.
    }
    if (recentRecovery) {
      await cleanupMockRegistrations({ force: true });
    } else {
      await cleanupMockRegistrations({ force: false });
    }
  } else {
    try {
      window.sessionStorage.removeItem(CONTROLLER_RECOVERY_KEY);
    } catch {
      // Ignore storage errors in restricted environments.
    }
    await cleanupMockRegistrations({ force: false });
  }

  const { worker } = await import('./mocks/browser');

  try {
    await startWorkerOnce(worker);
  } catch (initialError) {
    // Recover from stale or post-audit Service Worker registrations by unregistering and retrying once.
    await cleanupMockRegistrations({ force: true });
    try {
      await startWorkerOnce(worker);
    } catch (retryError) {
      console.error(
        'Failed to initialize Mock Service Worker:',
        retryError ?? initialError,
      );
    }
  }
}

function mountApp() {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    return;
  }
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

enableMockApi()
  .catch((error) => {
    console.error('Failed to initialize Mock Service Worker:', error);
  })
  .finally(mountApp);
