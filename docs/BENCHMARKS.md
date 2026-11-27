# Performance Benchmarks

This document records the **Phase 2 Baseline** measurements for SellerPanel before introducing advanced optimizations (debounced search, route-based code splitting, virtualization experiments, etc.).

## Environment & Methodology

- **Snapshot:** Phase 2 macOS-redesigned JSX/JS baseline (no Git repository initialized; source snapshot verified at `dist/` production build)
- **Hardware:** `11th Gen Intel(R) Core(TM) i3-1115G4 @ 3.00GHz` (4 logical cores), `6.75 GB` RAM
- **OS:** `Linux 7.0.0-43-generic (x64)`
- **Runtime / Browser:** Node.js `v24.22.0`, `Chromium 159.0.8154.6` (Playwright headless)
- **Viewport:** `1440×900`
- **Build Configuration:** `vite build` (`vite 7.3.8`) served via `vite preview`
- **Mock API Conditions:** MSW v2 intercepting locally in the browser; `60 ms` simulated API latency (`src/mocks/store.js`); deterministic Faker.js seed `42026`
- **Trials:** 3 warm-up runs + 20 measured trials for repeatable latency benchmarks (Benchmarks B, C, F); 3 independent desktop runs for Lighthouse (Benchmark E)

> **Important Context:** Because MSW intercepts API requests locally inside the browser, API latency and response timings reflect client-side JavaScript execution and Service Worker overhead rather than real network transfer or backend database performance.

## Baseline Summary

| Metric | Workload | Baseline result | Evidence | Limitations |
|---|---|---|---|---|
| Dataset scalability (1k) | 1,000 products (seed `42026`) | Init-to-table `882.05 ms`, `11.35 MB` JS heap, `0` errors | [baseline-benchmarks.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | Synthetic in-memory data; Chromium `performance.memory` only |
| Dataset scalability (10k) | 10,000 products (seed `42026`) | Init-to-table `894.90 ms`, `14.50 MB` JS heap, `0` errors | [baseline-benchmarks.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | Synthetic in-memory data |
| Dataset scalability (25k) | 25,000 products (seed `42026`) | Init-to-table `980.55 ms`, `22.03 MB` JS heap, `0` errors | [baseline-benchmarks.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | Synthetic in-memory data |
| Dataset scalability (50k) | 50,000 products (seed `42026`) | Init-to-table `1054.61 ms`, `26.32 MB` JS heap, `0` errors | [baseline-benchmarks.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | Largest tested synthetic dataset (`50,000`) |
| Table rendering (1k, 25/page) | 1,000 products, `pageSize=25` | `25` rows, `937` DOM nodes, pagination median `58.71 ms` (`p95: 100.29 ms`) | [baseline-benchmarks.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | Includes `60 ms` MSW delay |
| Table rendering (1k, 100/page) | 1,000 products, `pageSize=100` | `100` rows, `3,037` DOM nodes, pagination median `74.33 ms` (`p95: 130.56 ms`) | [baseline-benchmarks.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | Includes `60 ms` MSW delay |
| Table rendering (50k, 25/page) | 50,000 products, `pageSize=25` | `25` rows, `937` DOM nodes, pagination median `70.81 ms` (`p95: 131.84 ms`) | [baseline-benchmarks.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | Includes `60 ms` MSW delay + in-memory sort |
| Search efficiency | 9-char SKU (`40 ms`/key, 20 trials, uncached) | `9` API requests/trial (un-debounced), median `474.54 ms` (`p95: 478.70 ms`) | [baseline-benchmarks.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | Simulated local MSW search |
| Initial route JS bundle | Initial `/products` navigation | `1,224,720` raw bytes (`396,427` gzipped) across `2` JS chunks (`index` + `browser` MSW/Faker) | [baseline-benchmarks.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | No route splitting; MSW + Faker bundled in client demo |
| Lighthouse (`/products`) | Desktop `1440×900`, 3 runs (median) | Perf `81`, A11y `96`, BP `100`, LCP `173.96 ms`, TBT `0 ms`, CLS `0.4027` | [lighthouse-baseline.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/lighthouse-baseline.json) | `throttlingMethod: provided`; CLS caused by async skeleton height mismatch |
| Lighthouse (`/dashboard`) | Desktop `1440×900`, 3 runs (median) | Perf `100`, A11y `95`, BP `100`, LCP `180.45 ms`, TBT `0 ms`, CLS `0.0003` | [lighthouse-baseline.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | `throttlingMethod: provided` |
| Bulk status update | 25 page-selected rows, 20 trials | Median `233.40 ms` (`p95: 241.95 ms`), dashboard stats consistent | [baseline-benchmarks.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/baseline-benchmarks.json) | Page-scoped batch max `100`; local MSW store |
| Automated reliability | Lint + Vitest/RTL + Playwright E2E | ESLint `0` errors; Vitest `15/15` passed; Playwright E2E `4/4` passed | [e2e-results.json](file:///run/media/ankit/A034668734666070/my%20internship/benchmarks/results/baseline/e2e-results.json) | Simulated API & synthetic test data |

## Existing Baseline Optimizations (Preserved)

1. `keepPreviousData` in `useProductsQuery` (`src/features/products/hooks/useProducts.js`) to retain previous rows while fetching next pages/filters.
2. `AbortSignal` forwarding from TanStack Query through `apiFetch` (`src/utils/apiClient.js`) so superseded requests cancel cleanly.
3. `useMemo` and `useCallback` for TanStack Table column definitions, scoped selection reconciliation, and filter callbacks.
4. `loading="lazy"` on product row thumbnail images (`src/features/products/components/ProductTable.jsx`).
5. API-level pagination (`25 | 50 | 100`) keeping mounted DOM rows bounded (`25` rows = `937` DOM nodes even at `50,000` catalog records).
6. Query caching (`staleTime: 30_000`) and targeted query invalidation (`['products']`, `['inventory', 'summary']`).

## Identified Baseline Bottlenecks

1. **Un-debounced Search Input:** Typing a 9-character SKU sends `9` `/api/products` requests (`1` per keystroke).
2. **Large Initial Route JS Bundle:** `1,224,720` raw bytes (`396,427` gzipped) are loaded upfront without route-based code splitting, and Faker.js + MSW browser worker (`709,132` raw bytes) load eagerly on the initial route.
3. **Layout Shift on `/products` (CLS `0.4027`):** Summary-card and table loading skeletons do not match the height of the loaded 4-card + 25-row layout, causing vertical shift once MSW resolves.
4. **Full In-Memory Scan/Sort at 50k:** `mockProductStore.listProducts` re-filters and re-sorts all 50,000 items synchronously per query (~`1,054 ms` initial load at 50k vs `882 ms` at 1k).

## Reproduction Instructions

```bash
npm run build
npm run lint
npm run test:coverage
npm run test:e2e
npm run benchmark:baseline
npm run benchmark:lighthouse
```
