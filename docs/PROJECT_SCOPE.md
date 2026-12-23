# Project Scope

The current scope is the [simplified five-page seller workspace](SELLER_SIMPLIFICATION.md).

## Included

- Overview: a single page with basic totals, sales/order graphs, recent orders and stock alerts.
- Products: original CRUD, images, debounced/cancellable search, filters, cached sorting, API pagination and bulk publication updates.
- Orders: synthetic historical records, details, filtering/sorting/pagination and simple validated status transitions.
- Inventory: existing product data, retail value and quick stock adjustment.
- Settings: local store information, shared low-stock threshold and product page-size defaults.
- Attributed real retail sample with INR/demo adaptations, MSW, lazy routes and charting.
- Fixed-height macOS shell, collapsible desktop sidebar, mobile navigation and independently scrollable workspace.
- Automated verification and separate benchmark evidence per phase.

## Excluded

Real authentication, seller accounts, checkout, payments, refunds, shipping
integrations, messaging, marketing, warehouses, supplier purchasing, forecasting,
AI, backend servers and databases. No standalone Analytics page; its functionality
is integrated into Overview. No currency conversion or inventory cost model.

Historical Phase 3/4 reports describe their original workloads and are retained
as evidence, not assertions about the expanded application's current performance.
