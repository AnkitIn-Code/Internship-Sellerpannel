# SellerPanel — Synthetic Seller Workspace

SellerPanel is a beginner-friendly seller-management demo with a compact
macOS-inspired UI. It uses a small, attributed sample of real UCI retail records,
with explicitly adapted INR prices and demo stock/status fields.

See [current scope and dataset details](docs/SELLER_SIMPLIFICATION.md).
Earlier Phase 3–5 reports are historical and do not describe the current scope.

## Features

- **Overview:** one page with basic totals, two graphs, recent orders and stock alerts.
- **Products:** add, edit, delete, search, filter, sort and paginate products.
- **Orders:** view order details and update simple fulfilment statuses.
- **Inventory:** review stock and adjust quantities.
- **Settings:** save store information, low-stock threshold and table page size.

There is no Customers module or tabbed analytics workspace. Sidebar and content
share one connected application frame, with an 8px outer margin.

Default data: **75 products and 57 real invoices**, with adapted item prices of
**₹50–₹500**. Source prices were GBP; the fixed demo scale is **£1 → ₹100**,
not a current exchange rate. Dates/quantities are retained; stock, categories,
buyer aliases and fulfilment statuses are demo fields. All currency displays use
INR. See the in-app **About this dataset** link for attribution and limitations.

## Historical Phase 3 Performance Highlights (Corrected Baseline vs. Final)

- **Search Efficiency:** `-88.89%` initiated search requests for a 9-character SKU (`9 -> 1`, eliminating all `8` aborted intermediate requests).
- **Initial Bundle Weight:** `-41.71%` raw JS (`1,224,720 B -> 713,841 B`) and `-43.24%` gzipped JS (`396,427 B -> 225,010 B`) on `/products` via route code splitting, deterministic Mulberry32 generation replacing eager Faker locale bundles, and lazy Zod validation in MSW handlers.
- **Visual Stability & Lighthouse:** `/products` CLS reduced from `0.4027` to `0` (`-100%`), lifting Lighthouse Performance from `81` to `100`.
- **Large-Dataset Scalability:** Verified up to `50,000` products (`1,168.34 ms` init-to-table vs `1,350.44 ms` baseline; `25` mounted DOM rows / `937` total nodes via pagination).

## Technology Stack

- React 19 (JSX) + Vite + Tailwind CSS v4
- React Router + TanStack Query + TanStack Table
- React Hook Form + Zod
- Mock Service Worker (MSW) + deterministic Mulberry32 dataset generator
- Lucide React + lazy-loaded Recharts
- Vitest + React Testing Library + Playwright + Lighthouse

## Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Lint and build production bundle
npm run lint
npm run build

# Run unit & integration tests with coverage
npm run test:coverage

# Run Playwright E2E suite against vite preview
E2E_RESULTS_DIR=benchmarks/results/seller-simplified npm run test:e2e

# Run current measurements into new evidence directories
node benchmarks/scripts/run-benchmarks-phase5.mjs --stage=phase-5 --only=bundle,scalability,search
npm run benchmark:lighthouse -- --stage=phase-5
```

## Documentation & Evidence

- [Design System](docs/DESIGN_SYSTEM.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Project Scope](docs/PROJECT_SCOPE.md)
- [Performance Engineering Report](docs/PERFORMANCE_ENGINEERING.md)
- [Benchmarks Summary](docs/BENCHMARKS.md)
- Raw evidence: `benchmarks/results/baseline-corrected/` and `benchmarks/results/final/`

### Phase 4: macOS application shell

The shell uses a `100dvh` flex layout. Its sidebar is 220px expanded or 64px
collapsed; only `main#main-content` scrolls during normal desktop use. The
breadcrumb header sits outside that scroll region. The sidebar footer stays at
the bottom, with internal sidebar overflow available on unusually short screens.
Below 1024px, navigation uses the existing drawer with Escape, focus containment,
and focus restoration. Hidden navigation is removed from keyboard access.

The traffic lights are decorative. The collapse button has an accessible name,
expanded state, and tooltip; collapsed links retain accessible names and native
tooltips. The white workspace has an inset border and rounded corners, with a
thin visible scrollbar. Summary cards use gray inner surfaces and fixed heights
matching their loading skeletons. The informational MSW header badge was removed;
the mock API architecture remains unchanged.

Row menus listen to ancestor scroll events and close when their trigger leaves
the workspace. Dialogs can scroll within the viewport, and product tables retain
horizontal scrolling. Business logic, query cancellation/debouncing, pagination,
route splitting, mock indexing, and cached sorting are unchanged.

Verification artifacts are stored separately in
[`benchmarks/results/phase-4-shell`](benchmarks/results/phase-4-shell/):
screenshots at 1440, 1280, 1024, 768, and 390px, collapsed navigation, mobile drawer,
and the eight-test browser report. The final Lighthouse audit is in
[`benchmarks/results/phase-4-shell-final`](benchmarks/results/phase-4-shell-final/).
The first Phase 4 Lighthouse run overlapped a card-height correction and is
retained only as intermediate evidence. All earlier benchmark directories are
unchanged.

Reproduce the UI checks without overwriting historical evidence:

```sh
npm run lint
npm run build
npm run test:coverage
E2E_RESULTS_DIR=benchmarks/results/phase-4-shell npm run test:e2e
npm run benchmark:lighthouse -- --stage=phase-4-shell-final
```

Browser regressions cover independent scrolling, stationary sidebar/header,
document overflow, collapse/expand, row-menu tracking and dismissal, mobile drawer
keyboard access, horizontal tables, dialog bounds, scrollable forms, and short
viewports. Visual inspection covers desktop and mobile screenshots. Verification
uses Chromium on Linux; Safari/macOS-native scrollbar behavior and real-device
touch interaction have not been tested. The original reference image was not
attached to this phase, so refinement follows the supplied compact-card criteria
and the existing approved theme.

Final validation: lint and production build passed; all 19 unit/integration tests
and all 8 end-to-end tests passed. Coverage: 89.51% statements/lines, 81.23%
branches, 85.47% functions.

Lighthouse medians (three runs per route, desktop 1440×900, provided throttling):

| Route | Performance | Accessibility | Best practices | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Products | 100 | 96 | 100 | 193.14ms | 0ms | 0 |
| Overview | 100 | 95 | 100 | 467.15ms | 0ms | 0 |

The historical final report recorded Products LCP 204.64ms / CLS 0 and Overview
LCP 498.87ms / CLS 0.0003, with the same category scores and zero TBT. These local
runs show no regression in those measured metrics; timing differences are not a
guarantee of improvements across devices or browsers.

### Revised Phase 5 verification

All six pages and the three Overview tabs are implemented. Lint/build passed,
32 unit/integration tests and 14 E2E tests passed, and responsive checks cover
1440/1280/1024/768/390px. New evidence is under
[`benchmarks/results/phase-5`](benchmarks/results/phase-5/).

Both Products and the new Overview have median Lighthouse performance 100 and
CLS 0. Products loads 228,102 gzip bytes of initial JavaScript (+1.37% versus the
historical optimized build), without chart or business-data chunks. All search
trials were correct with one request each; rapid-typing p95 increased from
365.69ms to 558.23ms despite a lower median. Catalog correctness passed through
50,000 products. These are measured local results, not production guarantees.

See the [complete Phase 5 report and screenshot gallery](docs/PHASE_5_WORKSPACE.md)
for architecture, APIs, data relationships, business metric definitions, changed
files, verification details, performance comparisons, and known limitations.
