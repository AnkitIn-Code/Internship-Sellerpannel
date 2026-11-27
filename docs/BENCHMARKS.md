# Performance Benchmarks

This document summarizes the verified **Corrected Baseline** (`c9c7167`) vs. **Final Optimized** (`3d44ba5`) performance benchmarks for SellerPanel. For detailed experiment methodology, trade-offs, and rejected virtualization rationale, see [PERFORMANCE_ENGINEERING.md](PERFORMANCE_ENGINEERING.md).

## Environment & Methodology

- **Baseline Snapshot:** Commit `c9c7167` (`benchmarks/results/baseline-corrected/`); original Phase 2 pre-git artifacts preserved in `benchmarks/results/baseline-original/`
- **Final Verified Code Snapshot:** Commit `3d44ba5` + final regression/menu stabilization (`benchmarks/results/final/`)
- **Hardware:** `11th Gen Intel(R) Core(TM) i3-1115G4 @ 3.00GHz` (4 logical cores), `6.75 GB` RAM
- **OS & Runtimes:** `Linux 7.0.0-43-generic (x64)`, Node.js `v24.22.0`, `Chromium 159.0.8154.6` (Playwright headless)
- **Viewport & Server:** `1440×900`, `vite build` (`vite 7.3.8`) served via `vite preview`
- **Mock API Conditions:** MSW v2 intercepting locally in the browser; `60 ms` simulated API latency (`src/mocks/store.js`); deterministic seed `42026`
- **Trials:** 3 warm-up runs + 20 measured trials per latency benchmark (Playwright); 5 warmups + 30 trials per V8 store query (`profile-store.mjs`); 3 desktop runs per Lighthouse route

> **Important Context:** Because MSW intercepts requests inside the browser Service Worker without a backend server or external network, request and bundle timings isolate client-side execution, asset parsing, layout stability, and cache efficiency.

## Corrected Baseline vs. Final Results

| Metric | Workload | Corrected Baseline | Final Result | Change | Evidence |
|---|---|---|---|---|---|
| Search requests (`40 ms`/key) | 9-char uncached SKU, 20 trials | `9` initiated (`8` cancelled), `92.49 ms` last-key | `1` initiated (`0` cancelled), `351.89 ms` last-key | **-88.89%** requests (`+259.40 ms` debounce) | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| Search requests (`150 ms`/key) | 9-char uncached SKU, 20 trials | `9` initiated (`9` completed) | `1` initiated (`1` completed) | **-88.89%** requests | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| Initial `/products` JS (raw) | Cold route load | `1,224,720 B` (`2` chunks) | `713,841 B` (`2` chunks) | **-41.71%** (`-510,879 B`) | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| Initial `/products` JS (gzip) | Cold route load | `396,427 B` | `225,010 B` | **-43.24%** (`-171,417 B`) | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| Total initial assets (gzip) | HTML + CSS + JS + SVGs | `404,196 B` | `233,081 B` | **-42.33%** (`-171,115 B`) | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| Lighthouse (`/products`) | Desktop `1440×900`, 3-run median | Perf `81`, LCP `257.73 ms`, CLS `0.4027`, TBT `0 ms` | Perf `100`, LCP `204.64 ms`, CLS `0`, TBT `0 ms` | **+19 Perf**, **-100% CLS** | [final/lighthouse-results.json](../benchmarks/results/final/lighthouse-results.json) |
| Lighthouse (`/dashboard`) | Desktop `1440×900`, 3-run median | Perf `100`, LCP `206.29 ms`, CLS `0.0003`, A11y `95` | Perf `100`, LCP `498.87 ms`, CLS `0.0003`, A11y `95` | Perf `100` preserved | [final/lighthouse-results.json](../benchmarks/results/final/lighthouse-results.json) |
| Dataset scalability (1k) | 1,000 products (seed `42026`) | Init-to-table `918.01 ms`, `14.50 MB` heap | Init-to-table `992.94 ms`, `12.11 MB` heap | Parity (`0` errors) | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| Dataset scalability (10k) | 10,000 products | Init-to-table `1,050.11 ms`, `19.55 MB` heap | Init-to-table `928.33 ms`, `18.41 MB` heap | **-11.60%** load time | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| Dataset scalability (25k) | 25,000 products | Init-to-table `1,046.11 ms`, `17.36 MB` heap | Init-to-table `957.92 ms`, `26.32 MB` heap | **-8.43%** load time | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| Dataset scalability (50k) | 50,000 products | Init-to-table `1,350.44 ms`, `29.75 MB` heap | Init-to-table `1,168.34 ms`, `42.63 MB` heap | **-13.48%** load (`+12.88 MB` index heap) | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| V8 Store (`50k`, `createdAt:desc`) | Pure JS `listProducts` (30 trials) | `35.214 ms` median (`p95: 69.903 ms`) | `0.001 ms` median (`p95: 0.002 ms`) | **-99.997%** | [final/store-profile.json](../benchmarks/results/final/store-profile.json) |
| V8 Store (`50k`, `price:asc`) | Pure JS `listProducts` (30 trials) | `24.189 ms` median (`p95: 29.822 ms`) | `0 ms` (`<0.001 ms`) | **~-100%** | [final/store-profile.json](../benchmarks/results/final/store-profile.json) |
| V8 Store (`50k`, cat + stock filter) | Pure JS `listProducts` (30 trials) | `1.539 ms` median | `0.401 ms` median | **-73.94%** | [final/store-profile.json](../benchmarks/results/final/store-profile.json) |
| Table DOM & pagination (`50k`) | 50,000 products, `pageSize=25` | `25` rows / `937` nodes, `72.25 ms` median | `25` rows / `937` nodes, `82.91 ms` median | DOM bounded; MSW-bound | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| Bulk status update (`25` rows) | 20 trials + dashboard check | `263.04 ms` (`p95: 273.43 ms`), consistent | `272.14 ms` (`p95: 291.82 ms`), consistent | Consistent (`0` failures) | [final/benchmarks.json](../benchmarks/results/final/benchmarks.json) |
| Automated reliability | Lint + Vitest/RTL + Playwright E2E | Vitest `15/15` (`89.41%` stmts), E2E `4/4` | Vitest `19/19` (`89.84%` stmts), E2E `5/5` | `+4` unit/int, `+1` E2E | [final/e2e-results.json](../benchmarks/results/final/e2e-results.json) |

## Stage Evidence Directories

- `benchmarks/results/baseline-original/` — Archived Phase 2 unoptimized snapshot
- `benchmarks/results/baseline-corrected/` — Re-measured unoptimized commit (`c9c7167`) with corrected instrumentation
- `benchmarks/results/search-optimization/` — Optimization 1 (`useDebounce`) isolated run
- `benchmarks/results/bundle-optimization/` — Optimization 2 (route splitting, lightweight dataset generator, lazy Zod validation) isolated run
- `benchmarks/results/layout-optimization/` — Optimization 3 (CLS skeleton matching) isolated run
- `benchmarks/results/data-processing-optimization/` — Optimization 4 (`MockProductStore` indexing & `Int32Array` sort cache) isolated run
- `benchmarks/results/final/` — Complete final verification, screenshots, Lighthouse, store profile, and end-to-end suite

## Reproduction Instructions

```bash
npm run lint
npm run test:coverage
npm run build
npm run test:e2e
node benchmarks/scripts/run-benchmarks.mjs --stage=final
node benchmarks/scripts/run-lighthouse.mjs --stage=final
node benchmarks/scripts/profile-store.mjs --stage=final
```
