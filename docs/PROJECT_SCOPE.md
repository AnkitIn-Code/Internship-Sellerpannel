# Project Scope

## Included Features

- **Routes:** `/dashboard`, `/products`, `/products/new`, `/products/:id/edit` (with route-based code splitting for secondary routes).
- **macOS Design System:** Centralized CSS custom properties (`#F5F5F7`, `#EEEEF0`, `#FFFFFF`, `#1D1D1F`, `#7952D9` purple accent), Apple system font stack, compact density, dot status indicators, and CLS-matched skeleton geometry (`0` CLS on `/products`).
- **Dashboard (`/dashboard`):** Four live summary cards (Total, Active, Low Stock, Out of Stock) and a low-stock products table with edit links and catalog navigation.
- **Product Catalog (`/products`):** Four summary cards reusing `useInventorySummaryQuery()`, `250 ms` debounced search by product name or SKU, segmented control (`All` / `Active` / `Drafts`), category/stock/sort filters, paginated table (25/50/100) with three-dot row action menu, delete confirmation, and page-scoped bulk publication status updates.
- **Product Forms:** Shared create/edit form with Zod validation, unique SKU enforcement, and single-image local preview (JPEG/PNG/WebP ≤ 2 MB).
- **Mock API:** MSW REST endpoints backed by deterministic seeded Mulberry32 synthetic datasets (`1,000` default; tested up to `50,000`) and an indexed in-memory store.

## Explicitly Excluded Features

- Authentication, registration, and RBAC
- Payment, order, customer, and cart management
- Seller onboarding or profile settings
- Revenue analytics, charts, or CSV export
- Multi-image uploads, cloud storage, WebSockets, backend databases, or AI features
- Row virtualization (`@tanstack/react-virtual`), explicitly rejected because API pagination bounds mounted rows to `25` (`937` DOM nodes at `50,000` products)

## Milestones

- **Milestone 1 (Foundation):** Project setup, layout, shared UI primitives, initial routes. *(Complete)*
- **Milestone 2 (Functional Implementation):** MSW API, deterministic dataset, CRUD workflows, filtering/sorting/pagination, bulk updates, loading/error/empty states. *(Complete)*
- **Phase 2 (macOS UI Refinement, Verification & Performance Baseline):** macOS design tokens & UI redesign, expanded Vitest/RTL & Playwright E2E suites, visual screenshot verification, and baseline benchmarks. *(Complete)*
- **Phase 3 (Performance Engineering & Evidence Collection):** Benchmark methodology fixes, `250 ms` search debouncing, route-based code splitting & lightweight dataset generator, `0`-CLS loading skeletons, indexed `MockProductStore` queries, regression testing, and reproducible evidence. *(Complete)*
