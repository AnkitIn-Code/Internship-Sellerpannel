# Project Scope

## Included Features (Phase 2 Baseline)

- **Routes:** `/dashboard`, `/products`, `/products/new`, `/products/:id/edit`.
- **macOS Design System:** Centralized CSS custom properties (`#F5F5F7`, `#EEEEF0`, `#FFFFFF`, `#1D1D1F`, `#7952D9` purple accent), Apple system font stack, compact density, dot status indicators.
- **Dashboard (`/dashboard`):** Four live summary cards (Total, Active, Low Stock, Out of Stock) and a low-stock products table with edit links and catalog navigation.
- **Product Catalog (`/products`):** Four summary cards reusing `useInventorySummaryQuery()`, search by name or SKU, segmented control (`All` / `Active` / `Drafts`), category/stock/sort filters, paginated table (25/50/100) with three-dot row action menu, delete confirmation, and page-scoped bulk publication status updates.
- **Product Forms:** Shared create/edit form with Zod validation, unique SKU enforcement, and single-image local preview (JPEG/PNG/WebP ≤ 2 MB).
- **Mock API:** MSW REST endpoints backed by deterministic synthetic Faker.js datasets (1,000 default; tested up to 50,000).

## Explicitly Excluded Features

- Authentication, registration, and RBAC
- Payment, order, customer, and cart management
- Seller onboarding or profile settings
- Revenue analytics, charts, or CSV export
- Multi-image uploads, cloud storage, WebSockets, backend databases, or AI features

## Milestones

- **Milestone 1 (Foundation):** Project setup, layout, shared UI primitives, initial routes. *(Complete)*
- **Milestone 2 (Functional Implementation):** MSW API, deterministic dataset, CRUD workflows, filtering/sorting/pagination, bulk updates, loading/error/empty states. *(Complete)*
- **Phase 2 (macOS UI Refinement, Verification & Performance Baseline):** macOS design tokens & UI redesign, expanded Vitest/RTL & Playwright E2E suites, visual screenshot verification, and baseline benchmarks (Benchmarks A–F). *(Complete)*
- **Milestone 4 (Performance Optimization):** Evidence-driven optimizations (debounced search, route-based code splitting, CLS skeleton refinement, virtualization experiment where justified). *(Pending approval)*
- **Milestone 5 (Final Verification & Documentation):** Post-optimization benchmarks, comparison report, and resume evidence. *(Pending)*
