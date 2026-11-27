# SellerPanel — Product & Inventory Management Dashboard

SellerPanel is a frontend e-commerce Product and Inventory Management Dashboard built for merchants to manage their product catalog, stock availability, and publication status using a clean macOS-inspired administration interface.

> **Status:** Complete across Phase 2 (macOS UI refinement & functional verification) and Phase 3 (evidence-driven performance optimization achieving `100` Lighthouse Performance, `0` CLS on `/products`, `-41.71%` initial JS bundle, `-88.89%` search requests, and sub-millisecond `50,000`-item cached store sorts).

## Features

- **Catalog Overview (`/dashboard`):** Live inventory summary cards (Total, Active, Low Stock, Out of Stock) and a low-stock items table with quick edit links.
- **Product Management (`/products`):** Summary cards, `250 ms` debounced search by product name or SKU, Apple-style publication status segmented control (`All` / `Active` / `Drafts`), category & stock filters, sorting by name/price/stock/creation date, pagination (25, 50, 100 rows), three-dot row action menu, delete confirmation, and page-scoped bulk publication status updates.
- **Create & Edit Product (`/products/new`, `/products/:id/edit`):** Shared React Hook Form + Zod validated form with SKU uniqueness checks, local JPEG/PNG/WebP image previews (up to 2 MB) with object URL cleanup, and graceful handling of invalid product IDs.
- **Simulated Backend (MSW):** REST API endpoints intercepted in both development and production demo builds via Mock Service Worker, backed by deterministic seeded datasets (`1,000` default; tested up to `50,000`) and an indexed in-memory store.

## Performance Highlights (Corrected Baseline vs. Final)

- **Search Efficiency:** `-88.89%` initiated search requests for a 9-character SKU (`9 -> 1`, eliminating all `8` aborted intermediate requests).
- **Initial Bundle Weight:** `-41.71%` raw JS (`1,224,720 B -> 713,841 B`) and `-43.24%` gzipped JS (`396,427 B -> 225,010 B`) on `/products` via route code splitting, deterministic Mulberry32 generation replacing eager Faker locale bundles, and lazy Zod validation in MSW handlers.
- **Visual Stability & Lighthouse:** `/products` CLS reduced from `0.4027` to `0` (`-100%`), lifting Lighthouse Performance from `81` to `100`.
- **Large-Dataset Scalability:** Verified up to `50,000` products (`1,168.34 ms` init-to-table vs `1,350.44 ms` baseline; `25` mounted DOM rows / `937` total nodes via pagination).

## Technology Stack

- React 19 (JSX) + Vite + Tailwind CSS v4
- React Router + TanStack Query + TanStack Table
- React Hook Form + Zod
- Mock Service Worker (MSW) + deterministic Mulberry32 dataset generator
- Lucide React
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

# Run unit & integration tests with coverage (19/19 tests)
npm run test:coverage

# Run Playwright E2E suite against vite preview (5/5 tests)
npm run test:e2e

# Run reproducible benchmarks, Lighthouse, and store profiler
npm run benchmark:baseline
npm run benchmark:lighthouse
npm run benchmark:store
```

## Documentation & Evidence

- [Design System](docs/DESIGN_SYSTEM.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Project Scope](docs/PROJECT_SCOPE.md)
- [Performance Engineering Report](docs/PERFORMANCE_ENGINEERING.md)
- [Benchmarks Summary](docs/BENCHMARKS.md)
- Raw evidence: `benchmarks/results/baseline-corrected/` and `benchmarks/results/final/`
