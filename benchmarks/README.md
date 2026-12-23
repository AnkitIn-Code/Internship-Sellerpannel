# SellerPanel Benchmarks

This directory stores reproducible performance benchmark scripts, Lighthouse runners, store query profilers, and raw machine-readable evidence across every optimization stage.

## Structure

- `scripts/run-benchmarks.mjs` — Playwright-driven suite supporting `--stage=<name>` and `--only=<list>` for dataset scalability (`1k`–`50k`), table rendering & pagination latency, search request efficiency (`40 ms` & `150 ms` typing delays with `rAF` DOM polling), bundle/asset inspection, and bulk operations.
- `scripts/run-lighthouse.mjs` — Multi-run Lighthouse audit script (`--stage=<name>`) against the production `vite preview` build recording LCP, TBT, CLS, and `layoutShiftElements`.
- `scripts/profile-store.mjs` — Pure V8 micro-benchmark (`--stage=<name>`) for `mockProductStore.listProducts` outside MSW simulated latency.
- `results/baseline-original/` — Archived Phase 2 unoptimized snapshot.
- `results/baseline-corrected/` — Re-measured baseline commit (`c9c7167`) using corrected instrumentation.
- `results/search-optimization/` — Optimization 1 (debounced search).
- `results/bundle-optimization/` — Optimization 2 (route splitting, lightweight dataset generator, lazy Zod validation).
- `results/layout-optimization/` — Optimization 3 (CLS skeleton matching).
- `results/data-processing-optimization/` — Optimization 4 (`MockProductStore` indexing & `Int32Array` sort cache).
- `results/final/` — Complete final verification, screenshots, Lighthouse, store profile, and E2E test output.

## Running Benchmarks

```bash
npm run build
node benchmarks/scripts/run-benchmarks.mjs --stage=final
node benchmarks/scripts/run-lighthouse.mjs --stage=final
node benchmarks/scripts/profile-store.mjs --stage=final
```

## Phase 5 workspace verification

Use `run-benchmarks-phase5.mjs` for the expanded workspace. It retains the
original Products workloads and 20 measured trials after 3 warmups per search
typing speed, adapting only navigation to the new Overview Inventory tab.
Original benchmark scripts remain available for historical builds.

```sh
node benchmarks/scripts/run-benchmarks-phase5.mjs --stage=phase-5 --only=bundle,scalability,search
node benchmarks/scripts/run-lighthouse.mjs --stage=phase-5
```

Treat Overview as a new analytics workload. Do not directly compare its timing
against the former catalog-summary dashboard.
