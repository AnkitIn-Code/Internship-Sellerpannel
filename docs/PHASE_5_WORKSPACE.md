# Phase 5: Seller workspace (historical)

The current simplified scope is documented in [SELLER_SIMPLIFICATION.md](SELLER_SIMPLIFICATION.md). This report preserves the earlier phase and its measurements.

This is a frontend demonstration using synthetic business data, not a live store.
The revised Phase 5 requirements supersede the separate Analytics page proposal.

## Pages and navigation

| Page | Behavior |
| --- | --- |
| Overview | Summary, Sales, and Inventory tabs within `/dashboard`; URL-backed tab and 7/30/90-day selection |
| Products | Existing CRUD, images, search, filters, sorting, pagination, and bulk publication updates |
| Orders | Search by ID/customer, status filtering, date/amount sorting, pagination, order details, valid status transitions |
| Inventory | Existing product store, search/category/availability filters, quantity sorting, pagination, validated quick stock adjustment |
| Customers | Read-only search, spending/order-count sorting, pagination, details drawer and purchase history |
| Settings | Store name/email, low-stock threshold and default product page size; validated browser persistence and reset |

Workspace navigation contains Overview, Products, Orders, Inventory, and Customers.
Management contains Settings. There is no standalone Analytics page.
`/analytics` redirects to `/dashboard?tab=sales`.

Summary includes delivered revenue, total orders, unique customers, average order
value, prior-period comparisons, revenue and status charts, five recent orders,
five best sellers, and current inventory alerts. Sales reuses the revenue chart
and adds order volume, historical category revenue, best sellers, and a sortable
product-performance table. Inventory monitors current catalog totals, units,
retail value, stock health, category quantities, and five restocking candidates.
Its date selector is hidden and replaced with a current-inventory label.

## Architecture

React/JSX, Vite, Tailwind, React Router and TanStack Query remain in use. No
application Redux/Zustand store was added. Recharts has its own transitive
dependencies; it is imported only from the lazy Overview module.

- `features/analytics/calculations.js`: pure period, money, customer and sales calculations.
- `features/analytics/Charts.jsx`: shared responsive revenue, distribution and bar charts.
- `features/analytics/InventoryMonitor.jsx`: current-stock monitoring.
- `features/workspace/`: shared panels, cards, tables, query states, pagination adapter and cancellable query hooks.
- `features/orders/OrderDetails.jsx`: order details and status mutations.
- `features/inventory/StockAdjustment.jsx`: validates quantity and reuses the product mutation.
- `features/customers/CustomerDetails.jsx`: read-only customer drawer.
- `features/settings/`: a small localStorage-backed preferences module and React subscription.
- `mocks/businessStore.js`: lazy deterministic order/customer generation, listing, details and transitions.
- `mocks/store.js`: the original indexed product store, extended with current inventory aggregation.

Products remains eager. Overview, Orders, Inventory, Customers, Settings and the
product forms are lazy route modules. MSW dynamically imports the business store
only when an order/customer/analytics endpoint is requested. Loading Products
does not generate the customer/order dataset or load the chart module.

The Phase 4 `100dvh` shell remains: stationary sidebar and breadcrumb header,
independently scrolling main workspace, 220px/64px sidebar, mobile drawer,
short-viewport sidebar overflow, and horizontally scrollable tables.

## Data relationships and reproducibility

The product generator and default product seed **42026** are unchanged. Business
generation uses Mulberry32 with seed **42027**, **300 customers**, and **1,500
orders**, covering **180 UTC calendar dates** ending **2026-11-01**. The first
180 orders cover every date; subsequent dates and time-of-day are seeded random
values. Some customers have no orders, and some have multiple purchases.
Date selectors always use this fixed reference date, not the machine clock.

A customer has `id, name, email, createdAt`. An order has
`id, customerId, items, status, createdAt, updatedAt`.
Each item has `productId, productName, category, quantity, unitPrice`.
Order item `unitPrice` is an integer number of **USD cents**; existing product
prices remain decimal USD. At the snapshot boundary the product price is rounded
to cents. Totals multiply integer cents by integer quantities. Display formatting
converts cents to USD; AOV rounds to the nearest cent.

Historical item snapshots come from the original deterministic catalog, even if
Products was edited before the first Orders visit. Product renaming, repricing,
category changes and deletion do not rewrite historical sales. A deleted product
ID may remain in an order item intentionally. Customer relationships remain valid.

## Metric definitions

| Metric | Definition |
| --- | --- |
| Revenue | Sum of delivered order item totals in the selected period |
| Total orders | All orders created in the period, including Cancelled |
| Unique customers | Distinct customers with non-cancelled orders in the period |
| Average order value | Delivered revenue / delivered order count; zero if none |
| Customer order count | All-time non-cancelled orders for that customer |
| Customer spending | All-time delivered order revenue for that customer |
| Repeat customer | At least two non-cancelled orders |
| Units sold | Quantities on delivered orders |
| Category revenue | Delivered item totals grouped by historical category |
| Inventory retail value | Current product price × available stock; not cost |

Reports use **order creation date**, not payment, delivery, or settlement date.
Ranges include the selected number of UTC dates through the reference date.
The previous period is the immediately preceding equal-duration window. A zero
previous value with a positive current value displays “No prior-period baseline.”
Both zero displays 0%; negative changes remain negative. Empty results have
zero metrics, empty tables/lists, and labeled chart states.

## Mock API

All routes are MSW handlers, not a real server.

| Method and path | Parameters / response |
| --- | --- |
| GET `/api/orders` | `search, status, sortBy=createdAt\|amount, sortOrder, page, pageSize`; `{data, meta, summary}` |
| GET `/api/orders/:id` | `{data}` including customer, items, total cents and item count |
| PATCH `/api/orders/:id/status` | JSON `{status}`; returns updated `{data}` |
| GET `/api/customers` | `search, sortBy=spending\|orderCount, sortOrder, page, pageSize`; `{data, meta, summary}` |
| GET `/api/customers/:id` | `{data}` including calculated statistics and purchase history |
| GET `/api/analytics/overview` | `days=7\|30\|90`; metrics, comparisons, daily series, status/category/product breakdowns, recent orders |
| GET `/api/analytics/sales` | Same shared report contract; no separate UI route |
| GET `/api/inventory/summary` | Existing summary plus current units, retail-value cents, category quantities, health distribution and restocking candidates |
| GET/PATCH `/api/products[/:id]` | Existing listing and validated product mutation reused by Inventory |

List pagination supports 25/50/100 rows, bounded pages, and totals. Missing details
return 404; invalid transitions return 409; unsupported analytics ranges return
400. Errors use structured JSON with a message and code. Simulated errors/latency
continue to apply. Fetching passes AbortSignal through TanStack Query.

Allowed transitions: Pending → Shipped or Cancelled; Shipped → Delivered.
Delivered and Cancelled are terminal. The API validates transitions independently
of the buttons. Order changes invalidate all business query caches, including
orders, customers, and sales reporting. **Order status changes do not modify
stock**: these are historical synthetic records, not a fulfillment engine.

Product mutations invalidate the existing product and inventory-summary keys.
Both Overview's monitoring tab and inventory alerts consume that summary query.
Historical sales do not change when a current product changes.

## Settings behavior

Key: `sellerpanel_settings_v1`. Defaults: Seller workspace,
seller@example.com, threshold 10, page size 25. Store names contain 1–80
characters, email must be valid, thresholds are integers 1–1,000,000, and page
size is 25/50/100. Storage failures are surfaced rather than reported as saved.

A settings subscription invalidates query caches. The original product store
refreshes its cached stock classifications when the threshold changes. Badges,
forms, filters, inventory totals and dashboard alerts use the same threshold.
Zero is always out of stock. Products uses the saved default unless a page size
is explicitly present in the URL. Store name appears in the sidebar footer.
Currency remains USD; no misleading conversion preference is provided.

## Verification and artifacts

Run against a production build:

```sh
npm run lint
npm run build
npm run test:coverage
E2E_RESULTS_DIR=benchmarks/results/phase-5 npm run test:e2e
node benchmarks/scripts/run-benchmarks-phase5.mjs --stage=phase-5 --only=bundle,scalability,search
npm run benchmark:lighthouse -- --stage=phase-5
```

The Phase 5 benchmark adapter preserves the original workloads and trial counts;
only dashboard heading/tab navigation is adapted. Original benchmark scripts
and all earlier evidence remain untouched. Products comparisons use equivalent
catalog/search workloads. The new Overview is a different workload and is
measured separately, not scored as a direct improvement over the old dashboard.

Screenshots are in [Phase 5 screenshots](../benchmarks/results/phase-5/screenshots/):
each primary page at 1440px and 390px, plus Sales and Inventory monitoring tabs.
Browser checks cover 1440, 1280, 1024, 768 and 390px for every page, as well as
document overflow, stationary navigation, mobile links, dialog/form access,
date-filter independence, cache updates, settings persistence and lazy loading.

## Known limitations

- All business activity is synthetic. Orders/product edits are in-memory and reset on a full reload; settings alone persist locally.
- Historical orders do not reserve or decrement stock.
- Reporting uses a fixed date and order creation timestamps, not settlement dates.
- Customer listings scan the modest 1,500-order demo dataset; they are not designed as a production database.
- The product-performance table shows the full selected-period result; management lists use API pagination.
- Browser verification uses Chromium on Linux, not Safari or real touch devices.
- React component tests run in jsdom without chart geometry; chart layout and interaction are browser-tested.
- No authentication, checkout, payments, shipping, messaging, warehouses, database, forecasting or real backend is implemented.

## Changed files

New implementation files:

- `src/pages/OrdersPage.jsx`, `InventoryPage.jsx`, `CustomersPage.jsx`, `SettingsPage.jsx`.
- `src/features/analytics/{calculated domain utilities, charts, InventoryMonitor}` (`calculations.js`, `Charts.jsx`, `InventoryMonitor.jsx`).
- `src/features/workspace/api.js`, `components.jsx`.
- `src/features/orders/OrderDetails.jsx`, `inventory/StockAdjustment.jsx`, `customers/CustomerDetails.jsx`.
- `src/features/settings/settingsStore.js`, `useSettings.js`.
- `src/mocks/businessStore.js`.
- `src/tests/business.test.js`, `e2e/workspace.spec.js`.
- `benchmarks/scripts/run-benchmarks-phase5.mjs`, this document, and `benchmarks/results/phase-5/` artifacts.

Existing files extended for this phase:

- `src/app/router.jsx`; `src/components/layout/{AppShell,Sidebar,Topbar}.jsx`.
- `src/components/ui/Modal.jsx`, `Pagination.jsx`.
- `src/pages/DashboardPage.jsx`.
- `src/features/products/hooks/useProductFilters.js`; product `InventoryStatusBadge.jsx` and `ProductForm.jsx`.
- `src/features/dashboard/components/LowStockTable.jsx` (remove stale fixed-threshold wording).
- `src/mocks/dataset.js` (export existing PRNG), `handlers.js`, `store.js`; `src/utils/stock.js`.
- `src/tests/setup.js`, `products.integration.test.jsx`, `e2e/sellerpanel.spec.js`.
- `package.json`, `package-lock.json` (Recharts), README, architecture/scope documentation and benchmark README.

The working tree also retains earlier Phase 4 changes and screenshots; those were
not discarded or replaced. Existing product tests were retained, with old
Overview inventory assertions moved to the new Inventory tab and scoped to its
summary region. New tests add coverage rather than replacing product workflows.

## Screenshot gallery

| View | Desktop (1440px) | Mobile (390px) |
| --- | --- | --- |
| Overview Summary | [Desktop](../benchmarks/results/phase-5/screenshots/dashboard-1440.png) | [Mobile](../benchmarks/results/phase-5/screenshots/dashboard-390.png) |
| Overview Sales | [Desktop](../benchmarks/results/phase-5/screenshots/dashboard-sales-1440.png) | [Mobile](../benchmarks/results/phase-5/screenshots/dashboard-sales-390.png) |
| Overview Inventory | [Desktop](../benchmarks/results/phase-5/screenshots/dashboard-inventory-1440.png) | [Mobile](../benchmarks/results/phase-5/screenshots/dashboard-inventory-390.png) |
| Products | [Desktop](../benchmarks/results/phase-5/screenshots/products-1440.png) | [Mobile](../benchmarks/results/phase-5/screenshots/products-390.png) |
| Orders | [Desktop](../benchmarks/results/phase-5/screenshots/orders-1440.png) | [Mobile](../benchmarks/results/phase-5/screenshots/orders-390.png) |
| Inventory management | [Desktop](../benchmarks/results/phase-5/screenshots/inventory-1440.png) | [Mobile](../benchmarks/results/phase-5/screenshots/inventory-390.png) |
| Customers | [Desktop](../benchmarks/results/phase-5/screenshots/customers-1440.png) | [Mobile](../benchmarks/results/phase-5/screenshots/customers-390.png) |
| Settings | [Desktop](../benchmarks/results/phase-5/screenshots/settings-1440.png) | [Mobile](../benchmarks/results/phase-5/screenshots/settings-390.png) |

## Final Phase 5 verification

Lint and the production build passed. All **32 unit/integration tests** (four
files) and **14 end-to-end tests** passed. Statement/line coverage is **75.90%**,
branch coverage **81.97%**, and function coverage **81.63%**. Browser E2E tests
are not included in those coverage percentages. The machine-readable
[verification record](../benchmarks/results/phase-5/verification.json) and
[E2E report](../benchmarks/results/phase-5/e2e-results.json) preserve the results.

All six pages passed document-overflow and navigation checks at 1440, 1280,
1024, 768 and 390px. Desktop sidebars remained stationary and did not scroll
at the tested normal heights. Short-view navigation, form scrolling, dialog
bounds, collapse/expansion and row-menu tracking also passed.

### Equivalent Products workload comparison

| Measurement | Historical optimized Phase 3 final | Phase 5 |
| --- | ---: | ---: |
| Products initial JavaScript (raw bytes) | 713,841 | 722,546 |
| Products initial JavaScript (gzip bytes) | 225,010 | 228,102 |
| Rapid typing (40ms/key), last-key latency median | 351.89ms | 319.21ms |
| Rapid typing (40ms/key), last-key latency p95 | 365.69ms | 558.23ms |
| Realistic typing (150ms/key), last-key latency median | 232.62ms | 220.55ms |
| Realistic typing (150ms/key), last-key latency p95 | 257.35ms | 247.88ms |

Products initial JavaScript grew **1.22% raw / 1.37% gzip**. Only the application
and MSW browser chunks load initially; the dashboard/Recharts and business-data
chunks load later. Every measured search returned the correct SKU with exactly
one initiated and completed request, and no cancelled requests: 20 trials each
at 40ms/key and 150ms/key, after three warmups. The measured rapid-typing p95
regressed despite a lower median. This result is retained; the cause was not
isolated, and no claim of unchanged tail latency is made.

Listing/search/category filtering/pagination/cross-page sorting passed for
1,000, 10,000, 25,000 and 50,000 products with zero browser errors. At 50,000,
initial table availability measured **1,034.04ms**, compared with the historical
**1,168.34ms**. These single initialization measurements are not a guarantee
across machines or runs. Browser, Node, CPU, OS, viewport and simulated latency
match the historical report metadata. See the full
[benchmark report](../benchmarks/results/phase-5/benchmarks.json).

### Lighthouse, three runs per route

Desktop 1440×900, provided throttling, production preview:

| Route | Performance | Accessibility | Best practices | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Products | 100 | 96 | 100 | 175.26ms | 0ms | 0 |
| Overview (new workload) | 100 | 97 | 100 | 477.85ms | 46.5ms | 0 |

Products retained its Phase 4 median performance/accessibility/best-practices
scores (100/96/100) and zero CLS/TBT; Phase 4 Products LCP was 193.14ms.
Overview is a new charting/reporting workload: its performance runs were
100, 96, and 100, with median 100. It is not directly compared with the old
catalog-summary dashboard. Full evidence is in the
[Lighthouse report](../benchmarks/results/phase-5/lighthouse-results.json).
