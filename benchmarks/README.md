# SellerPanel Benchmarks

This directory stores reproducible performance benchmark scripts and raw machine-readable evidence.

## Structure

- `scripts/run-benchmarks.mjs` — Playwright-driven baseline benchmarks for dataset scalability (1k–50k), table rendering & pagination latency, search API request efficiency, initial route JavaScript bundle bytes, and bulk operations.
- `scripts/run-lighthouse.mjs` — Multi-run Lighthouse audit script against the production `vite preview` build.
- `results/baseline/` — Raw JSON, CSV, and screenshot evidence captured for the Phase 2 baseline.

## Running Baseline Benchmarks

```bash
npm run build
npm run benchmark:baseline
npm run benchmark:lighthouse
```
