# SellerPanel — Product & Inventory Management Dashboard

SellerPanel is a frontend e-commerce Product and Inventory Management Dashboard built for merchants to manage their product catalog, stock availability, and publication status using a clean macOS-inspired administration interface.

> **Status:** Phase 2 complete (macOS UI refinement, Vitest + Playwright verification, and reproducible baseline benchmarks). Advanced optimizations are pending approval.

## Features

- **Catalog Overview (`/dashboard`):** Live inventory summary cards (Total, Active, Low Stock, Out of Stock) and a low-stock items table with quick edit links.
- **Product Management (`/products`):** Summary cards, search by product name or SKU, Apple-style publication status segmented control (`All` / `Active` / `Drafts`), category & stock filters, sorting by name/price/stock/creation date, pagination (25, 50, 100 rows), three-dot row action menu, and page-scoped bulk publication status updates.
- **Create & Edit Product (`/products/new`, `/products/:id/edit`):** Shared React Hook Form + Zod validated form with SKU uniqueness checks, local JPEG/PNG/WebP image previews (up to 2 MB) with object URL cleanup, and graceful handling of invalid product IDs.
- **Simulated Backend (MSW):** REST API endpoints intercepted in both development and production demo builds via Mock Service Worker, backed by deterministic Faker.js synthetic datasets (1,000 default; tested up to 50,000).

## Technology Stack

- React 19 (JSX) + Vite + Tailwind CSS v4
- React Router + TanStack Query + TanStack Table
- React Hook Form + Zod
- Mock Service Worker (MSW) + Faker.js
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

# Run unit & integration tests with coverage
npm run test:coverage

# Run Playwright E2E suite (against vite preview)
npm run test:e2e

# Run reproducible baseline benchmarks & Lighthouse
npm run benchmark:baseline
npm run benchmark:lighthouse
```

## Documentation & Evidence

- [Design System](docs/DESIGN_SYSTEM.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Project Scope](docs/PROJECT_SCOPE.md)
- [Benchmarks & Baseline Results](docs/BENCHMARKS.md)
- Raw baseline outputs: `benchmarks/results/baseline/`
