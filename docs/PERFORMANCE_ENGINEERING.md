# SellerPanel — Performance Engineering Report

This document details the Phase 3 performance audit, benchmark methodology corrections, isolated optimization experiments, architectural trade-offs, and final verified results for SellerPanel.

---

## 1. Methodology Audit & Baseline Corrections

Before implementing optimizations, the Phase 2 baseline (`benchmarks/results/baseline-original/`) was archived untouched, initialized into a local Git repository (`c9c7167`), and re-benchmarked into `benchmarks/results/baseline-corrected/` after fixing instrumentation defects:

1. **Scalability Filter Verification Race:** The Phase 2 script read `filteredSummaryText` immediately after selecting `Electronics`, before the `60 ms` MSW query resolved. It was updated to wait for exact deterministic counts (`Math.ceil(datasetSize / 6)` — e.g. `8,334 products found` at `50,000` records) plus cross-page `price:asc`/`price:desc` verification across pages 1 and 2.
2. **Search Trial Contamination & Coarse Waiting:** Search trials previously reused the same tab without resetting cache/query state, lacked separation between `requestsInitiated` vs `requestsCompleted` vs `requestsCancelled`, tested only `40 ms`/keystroke typing, and used default Playwright `locator.waitFor()` backoff buckets. We isolated each trial in a fresh `/products` load, tracked initiated/completed/cancelled requests separately, added `150 ms`/keystroke realistic typing, switched DOM observation to `requestAnimationFrame` polling, and measured both first-keystroke and last-keystroke latency.
3. **Full Initial Asset & Lazy-Chunk Accounting:** Bundle measurement now logs both `/products` initial JS chunks (`index` + `browser`) and total initial page transfer (HTML, CSS, JS, and category SVG placeholders), plus incremental chunks fetched when navigating to `/dashboard` and `/products/new`.
4. **In-Memory Store Micro-Benchmark (`benchmarks/scripts/profile-store.mjs`):** Separates pure JavaScript query computation in `mockProductStore.listProducts` (30 trials, 5 warmups) from the fixed `60 ms` simulated MSW network delay.

---

## 2. Optimization Experiments (Isolated & Measured)

### Optimization 1 — Debounced Search (`search-optimization/`)

- **Problem:** Controlled URL search fired `GET /api/products` on every keystroke (`9` requests initiated and `8` cancelled via `AbortController` for a 9-character SKU at `40 ms`/key; `9` initiated and `9` completed at `150 ms`/key).
- **Implementation:** Created [`useDebounce`](../src/hooks/useDebounce.js) (`SEARCH_DEBOUNCE_MS = 250`) and decoupled local `searchInput` state from committed URL parameters in [`ProductsPage`](../src/pages/ProductsPage.jsx) and [`ProductFilters`](../src/features/products/components/ProductFilters.jsx). External URL changes (browser Back/Forward, Filter Reset) synchronize back into `searchInput` via `committedSearchRef`; clicking `Clear search` updates both input and URL immediately without waiting `250 ms`.
- **Measured Impact:** Initiated requests dropped from **9 -> 1** (`-88.89%`) for both `40 ms` and `150 ms` typing cadences, and cancelled requests dropped from **8 -> 0** (`-100%`). Last-keystroke-to-results latency shifted from `92.49 ms` to `351.89 ms` at `40 ms`/key (`+259.40 ms` bounded by the `250 ms` settle window).

### Optimization 2 — Route Code Splitting & Generator/Validation Footprint (`bundle-optimization/`)

- **Problem:** `/products` eagerly loaded all 4 routes (`DashboardPage`, `CreateProductPage`, `EditProductPage`), `ProductForm` + `zod` schema, and `@faker-js/faker`'s full `en` locale dictionary inside `dist/assets/browser-*.js` (`709,132 B`), totaling `1,224,720 B` raw (`396,427 B` gzipped) initial JS.
- **Implementation:**
  - Converted `/dashboard`, `/products/new`, and `/products/:id/edit` in [`router.jsx`](../src/app/router.jsx) to `React.lazy()` with a lightweight `<Suspense>` fallback while keeping `/products` eager for primary entry.
  - Replaced `@faker-js/faker` imports in [`dataset.js`](../src/mocks/dataset.js) with a zero-dependency Mulberry32 deterministic PRNG and compact commerce word catalogs (preserving identical schema, deterministic seed behavior, and category math). Note: `@faker-js/faker` remains in `package.json` cleanly unused by any runtime or bundle module (verified by `npm run build`).
  - Lazy-loaded `productSchema` (`zod`) in [`handlers.js`](../src/mocks/handlers.js) inside `POST /api/products` and `PATCH /api/products/:id`.
- **Measured Impact:** Initial `/products` JS dropped from **1,224,720 B -> 713,841 B** raw (**-41.71%**) and **396,427 B -> 225,010 B** gzipped (**-43.24%**). `DashboardPage` (`5,685 B` raw), `CreateProductPage` (`1,497 B`), `EditProductPage` (`2,561 B`), `ProductForm` (`49,669 B`), and `productSchema` (`54,292 B`) were moved off the critical path.

### Optimization 3 — Layout Shift Elimination (`layout-optimization/`)

- **Problem:** `/products` recorded a median Desktop Lighthouse CLS of `0.4027` (Performance `81`) because its loading state rendered compact placeholder boxes shorter than the loaded 4 summary cards and 25-row paginated table.
- **Implementation:** Stabilized card heights (`min-h-[102px]`, `min-h-7` header row) in [`DashboardSummaryCard`](../src/features/dashboard/components/DashboardSummaryCard.jsx) and aligned the loading skeleton in [`ProductsPage`](../src/pages/ProductsPage.jsx) to reserve exact header, 12-row `h-[52px]` table body, and `h-[57px]` pagination dimensions before data arrives.
- **Measured Impact:** Desktop Lighthouse `/products` median CLS fell from **0.4027 -> 0** (`layoutShiftElements: []`), lifting `/products` Lighthouse Performance from **81 -> 100** (`+19` points) and improving median LCP from `257.73 ms` to `204.64 ms`.

### Optimization 4 — Large-Dataset Mock Store Indexing (`data-processing-optimization/` & `final/`)

- **Problem:** At `50,000` products, `mockProductStore.listProducts` copied and re-sorted the full array per request while calling `Date.parse()` and `localeCompare()` inside sort comparators (`35.214 ms` median for `createdAt:desc`, `24.189 ms` for `price:asc` in V8 outside the `60 ms` MSW delay).
- **Implementation:** Refactored [`MockProductStore`](../src/mocks/store.js) to maintain:
  - Parallel flat precomputed metadata arrays (`nameLower`, `skuLower` as flat V8 strings—avoiding ConsString concatenation overhead—plus numeric `createdAtMs`, `stockAvailability`, and `seq`),
  - `Map` indexes (`byId`, `skuToId`) for `O(1)` lookup and duplicate-SKU checks,
  - Lazily populated `sortedCache` storing compact `Int32Array` index arrays per `sortBy:sortOrder` using numeric/codepoint comparators (preserving `sortedCache` across status-only `bulkUpdateStatus` mutations),
  - Swap-and-pop `O(1)` deletion across parallel arrays, and
  - Cached `summaryCache` for `getInventorySummary()`.
- **Measured Impact & Trade-Off:** Pure V8 query time at `50,000` items dropped from `35.214 ms -> 0.001 ms` (`createdAt:desc`), `24.189 ms -> <0.001 ms` (`price:asc`), and `1.539 ms -> 0.401 ms` (`filterCategoryAndStock`), reducing browser E2E `50,000`-item `initToTableVisibleMs` from `1,350.44 ms` to `1,168.34 ms` (**-13.48%**). Substring scans (`searchSkuExact`, `searchNameSubstring`) stayed near parity (`5.433 ms -> 5.515 ms` and `6.180 ms -> 6.282 ms`) at `50,000` items, while total `50,000`-item JS heap increased from `29.75 MB` to `42.63 MB` (`+12.88 MB`) to hold precomputed indexes and `Int32Array` sort tables.

---

## 3. Rejected Optimization — Table Virtualization (`@tanstack/react-virtual`)

**Decision:** Do **not** add row virtualization to [`ProductTable`](../src/features/products/components/ProductTable.jsx).

**Justification:**
- SellerPanel uses server/API-style pagination (`pageSize` of `25`, `50`, or `100`).
- DOM node count in Chromium stays flat regardless of catalog scale: **25 rows / 937 DOM nodes** at `1,000` products AND **25 rows / 937 DOM nodes** at `50,000` products (`100` rows = `3,037` DOM nodes).
- Pagination latency at `50,000` products is `82.91 ms` median (`144.41 ms` p95), dominated by the `60 ms` simulated network delay rather than DOM rendering.
- Adding a fixed-height scroll container for virtualization would break table sticky/keyboard/focus semantics, complicate responsive horizontal scrolling, and add library weight with zero measurable rendering improvement. Virtualization becomes justified only if a future requirement removes pagination to render >500 simultaneous rows in one view.

---

## 4. Final Verified Baseline-vs-Final Comparison

| Metric | Corrected Baseline (`c9c7167`) | Final (`3d44ba5`) | Improvement |
|---|---|---|---|
| Search requests initiated (`40 ms`/key) | `9` median (`8` cancelled) | `1` median (`0` cancelled) | **-88.89%** initiated; **-100%** cancelled |
| Search requests initiated (`150 ms`/key) | `9` median (`9` completed) | `1` median (`1` completed) | **-88.89%** requests |
| Initial `/products` JS bundle (raw) | `1,224,720 B` | `713,841 B` | **-41.71%** (`-510,879 B`) |
| Initial `/products` JS bundle (gzip) | `396,427 B` | `225,010 B` | **-43.24%** (`-171,417 B`) |
| Total initial `/products` assets (gzip) | `404,196 B` | `233,081 B` | **-42.33%** (`-171,115 B`) |
| Lighthouse `/products` CLS (median) | `0.4027` | `0` | **-100.00%** |
| Lighthouse `/products` Perf (median) | `81` | `100` | **+19 pts** |
| Lighthouse `/products` LCP (median) | `257.73 ms` | `204.64 ms` | **-20.60%** |
| 50k `initToTableVisibleMs` | `1,350.44 ms` | `1,168.34 ms` | **-13.48%** |
| 50k V8 `defaultCreatedAtDesc` query | `35.214 ms` | `0.001 ms` | **-99.997%** |
| 50k V8 `sortPriceAsc` query | `24.189 ms` | `< 0.001 ms` | **~-100%** |
| 50k V8 `filterCategoryAndStock` | `1.539 ms` | `0.401 ms` | **-73.94%** |
| Test suite & coverage | 15 unit/int (`89.41%` stmts), 4 E2E | 19 unit/int (`89.84%` stmts), 5 E2E | `+4` unit/int, `+1` E2E (`100%` pass) |
