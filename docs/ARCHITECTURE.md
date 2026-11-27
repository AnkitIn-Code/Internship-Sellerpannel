# Architecture

## Overview

SellerPanel follows a feature-based frontend architecture in React + JSX separating design tokens, reusable UI primitives, macOS-inspired layout chrome, domain features (`dashboard`, `products`), and the simulated MSW API layer.

## Directory Structure

- `src/styles/index.css`: CSS custom properties (`--sp-*`) and Tailwind v4 `@theme` design tokens. See [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
- `src/app/`: Application root (`App.jsx`), React Query & Toast providers (`providers.jsx`, `queryClient.js`), and route definitions (`router.jsx`).
- `src/components/ui/`: Reusable accessible UI primitives (`Button`, `Input`, `Select`, `Checkbox`, `Badge`, `Modal`, `ConfirmationDialog`, `LoadingSpinner`, `Skeleton`, `EmptyState`, `ErrorState`, `Pagination`, `Toast`).
- `src/components/layout/`: macOS-inspired application shell (`AppShell`, collapsible `220px` `Sidebar` in `#EEEEF0`, breadcrumb `Topbar`).
- `src/features/dashboard/`: Summary metric cards (`DashboardSummaryCard`), low-stock table (`LowStockTable`), and inventory summary API client.
- `src/features/products/`: Product schemas, constants, API client, React Query hooks, URL filter hook, table with three-dot row action menu (`ProductRowActions`), toolbar with segmented publication status control (`ProductFilters`), bulk toolbar, form, and image preview.
- `src/mocks/`: Deterministic Faker.js dataset generator (`dataset.js`), in-memory store (`store.js`), MSW request handlers (`handlers.js`), and browser worker setup (`browser.js`).
- `src/pages/`: Route-level page components for `/dashboard`, `/products`, `/products/new`, and `/products/:id/edit`.

## State Management & Data Flow

1. **Server State (TanStack Query):** Queries fetch from `/api/*` using the native `fetch` API with `AbortSignal` support and `keepPreviousData`. Both `DashboardPage` and `ProductsPage` reuse `useInventorySummaryQuery()`. Mutations (`create`, `update`, `delete`, `bulkUpdate`) invalidate `['products']` and `['inventory', 'summary']`.
2. **URL State (`useProductFilters`):** Search text, category, publication status, stock availability, sorting, page, and page size are stored in `URLSearchParams`. Filter/sort/page-size changes reset `page` to `1`.
3. **Form State (React Hook Form + Zod):** `ProductForm` validates fields synchronously with `productFormSchema` and maps server `409 Conflict` duplicate-SKU responses back onto the `sku` field.
4. **Local UI State:** Sidebar collapse state, delete confirmation modal target, row action menu state, and page-scoped bulk selection (keyed by serialized query parameters).

## Mock API & Image Storage Trade-offs

- **MSW in Dev and Demo Builds:** `src/main.jsx` registers `/mockServiceWorker.js` unconditionally so the static `vite build` demo works without a backend server.
- **Image Handling:** `ProductImagePreview` validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and file size (≤ 2 MB), creates temporary `blob:` URLs via `URL.createObjectURL` for preview, revokes them on replacement/removal/unmount, and encodes the selected image as a Data URL in the mock store so thumbnails persist across route navigation within the session.
