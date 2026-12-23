# Architecture

## Overview

SellerPanel follows a feature-based frontend architecture in React 19 + JSX separating design tokens, reusable UI primitives, macOS-inspired layout chrome, domain features (products, orders, inventory, analytics and settings), and the simulated MSW API layer.

See [the current simplified workspace](SELLER_SIMPLIFICATION.md) for imported data, INR adaptations and the five-page scope. The Phase 5 report is historical.

## Directory Structure

- `src/styles/index.css`: CSS custom properties (`--sp-*`) and Tailwind v4 `@theme` design tokens. See [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
- `src/app/`: Application root (`App.jsx`), React Query & Toast providers (`providers.jsx`, `queryClient.js`), and route-split definitions (`router.jsx` keeping `/products` eager while lazy-loading `/dashboard`, `/products/new`, `/products/:id/edit`, `/orders`, `/inventory`, and `/settings`).
- `src/components/ui/`: Reusable accessible UI primitives (`Button`, `Input`, `Select`, `Checkbox`, `Badge`, `Modal`, `ConfirmationDialog`, `LoadingSpinner`, `Skeleton`, `EmptyState`, `ErrorState`, `Pagination`, `Toast`).
- `src/components/layout/`: macOS-inspired application shell (`AppShell`, collapsible `220px` `Sidebar` in `#EEEEF0`, breadcrumb `Topbar`).
- `src/features/dashboard/`: Catalog summary cards, retained low-stock table component, and shared inventory summary API client. Business dashboard components live under `features/analytics`.
- `src/features/products/`: Product schemas (`zod`), constants, API client, React Query hooks, URL filter hook, table with three-dot row action menu (`ProductRowActions` with viewport-anchored scroll repositioning), toolbar with segmented publication status control (`ProductFilters`), bulk toolbar, form, and image preview.
- `src/hooks/`: Shared hooks (`useDebounce.js`, `useToast.js`).
- `src/mocks/`: Deterministic seeded Mulberry32 generator (`dataset.js`), indexed in-memory store (`store.js` with `Map` SKU/ID indexes, parallel lowercased query arrays, `Int32Array` sort cache, and cached summary metrics), MSW handlers (`handlers.js` with lazy schema validation on `POST`/`PATCH`), and browser worker setup (`browser.js`).
- `src/pages/`: Five primary workspace pages plus product creation/editing. Analytics is internal to Overview.

## State Management & Data Flow

1. **Server State (TanStack Query):** Queries fetch from `/api/*` using the native `fetch` API with `AbortSignal` support and `keepPreviousData`. Both `DashboardPage` and `ProductsPage` reuse `useInventorySummaryQuery()`. Mutations (`create`, `update`, `delete`, `bulkUpdate`) invalidate `['products']` and `['inventory', 'summary']`.
2. **URL & Debounced Search State (`useProductFilters` + `useDebounce`):** Search text, category, publication status, stock availability, sorting, page, and page size live in `URLSearchParams`. Visible search input updates synchronously while committed query/URL updates are debounced by `250 ms`, with immediate clear support and ref-guarded Back/Forward synchronization. Filter/sort/page-size changes reset `page` to `1`.
3. **Form State (React Hook Form + Zod):** `ProductForm` validates fields synchronously with `productFormSchema` and maps server `409 Conflict` duplicate-SKU responses back onto the `sku` field.
4. **Local UI State:** Sidebar collapse state, delete confirmation modal target, row action menu state, and page-scoped bulk selection (keyed by serialized query parameters).

## Mock API & Performance Engineering Trade-offs

- **MSW in Dev and Demo Builds:** `src/main.jsx` registers `/mockServiceWorker.js` unconditionally so the static `vite build` demo works without a backend server.
- **Image Handling:** `ProductImagePreview` validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and file size (≤ 2 MB), creates temporary `blob:` URLs via `URL.createObjectURL` for preview, revokes them on replacement/removal/unmount, and encodes the selected image as a Data URL in the mock store so thumbnails persist across route navigation within the session.
- **Pagination over Table Virtualization:** Catalog tables paginate `25 | 50 | 100` rows at the API layer (historically `937` DOM nodes in Phase 3; current measurements are recorded separately), eliminating virtualization complexity without sacrificing scroll or table responsiveness. See [PERFORMANCE_ENGINEERING.md](PERFORMANCE_ENGINEERING.md).
