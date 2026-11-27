import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Micro-benchmark for mockProductStore query processing outside browser MSW latency.
// Uses Vite SSR/Node loader? Store imports '@/utils/stock' so we resolve alias cleanly or use dynamic Vite createServer ssrLoadModule.
import { createServer } from 'vite';

const ROOT = process.cwd();
const TRIALS = 30;
const WARMUP = 5;

function parseStage() {
  const arg = process.argv.slice(2).find((a) => a.startsWith('--stage='));
  return arg ? arg.slice('--stage='.length) : 'baseline-corrected';
}

function getGitHead() {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: ROOT })
      .toString()
      .trim();
  } catch {
    return 'no-git';
  }
}

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1,
  );
  return Number(sorted[idx].toFixed(3));
}

function summarizeMs(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  return {
    trials: values.length,
    medianMs: Number(median.toFixed(3)),
    p95Ms: percentile(sorted, 95),
    minMs: Number(sorted[0].toFixed(3)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(3)),
  };
}

function measureQuery(store, params) {
  for (let i = 0; i < WARMUP; i += 1) {
    store.listProducts(params);
  }
  const times = [];
  let lastMeta = null;
  for (let i = 0; i < TRIALS; i += 1) {
    const t0 = performance.now();
    const res = store.listProducts(params);
    times.push(performance.now() - t0);
    lastMeta = res.meta;
  }
  return {
    ...summarizeMs(times),
    totalItemsMatched: lastMeta.totalItems,
  };
}

async function main() {
  const stage = parseStage();
  const resultsDir = path.join(ROOT, 'benchmarks/results', stage);
  fs.mkdirSync(resultsDir, { recursive: true });

  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  });

  try {
    const { mockProductStore } = await vite.ssrLoadModule('/src/mocks/store.js');

    const sizes = [1000, 10000, 25000, 50000];
    const workloads = [];

    for (const count of sizes) {
      const initT0 = performance.now();
      mockProductStore.reset({ count, seed: 42026, latencyMs: 0 });
      const datasetInitMs = Number((performance.now() - initT0).toFixed(3));

      workloads.push({
        datasetSize: count,
        datasetInitMs,
        defaultCreatedAtDesc: measureQuery(mockProductStore, {
          page: 1,
          pageSize: 25,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        }),
        searchSkuExact: measureQuery(mockProductStore, {
          search: 'ELC-00043',
          page: 1,
          pageSize: 25,
        }),
        searchNameSubstring: measureQuery(mockProductStore, {
          search: 'Ergonomic',
          page: 1,
          pageSize: 25,
        }),
        filterCategoryAndStock: measureQuery(mockProductStore, {
          category: 'Electronics',
          stockStatus: 'low_stock',
          page: 1,
          pageSize: 25,
        }),
        sortPriceAsc: measureQuery(mockProductStore, {
          sortBy: 'price',
          sortOrder: 'asc',
          page: 1,
          pageSize: 25,
        }),
      });
    }

    const output = {
      stage,
      gitCommit: getGitHead(),
      timestamp: new Date().toISOString(),
      note: 'Pure Node/V8 in-memory mockProductStore.listProducts execution time (excluding MSW network interception and 60ms simulated latency).',
      trials: TRIALS,
      warmup: WARMUP,
      workloads,
    };

    const outPath = path.join(resultsDir, 'store-profile.json');
    fs.writeFileSync(outPath, JSON.stringify(output, null, 2));
    console.log(`Store query profile saved to ${outPath}`);
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
