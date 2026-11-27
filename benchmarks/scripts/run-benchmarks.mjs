import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import zlib from 'node:zlib';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const RESULTS_DIR = path.join(ROOT, 'benchmarks/results/baseline');
const PORT = 4174;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const TRIALS = 20;
const WARMUP_RUNS = 3;

function percentile(values, p) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1,
  );
  return Number(sorted[idx].toFixed(2));
}

function summarize(values) {
  if (values.length === 0) {
    return { trials: 0, medianMs: null, p95Ms: null, minMs: null, maxMs: null };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  return {
    trials: values.length,
    medianMs: Number(median.toFixed(2)),
    p95Ms: percentile(sorted, 95),
    minMs: Number(sorted[0].toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
  };
}

async function waitForServer(url, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server still starting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server did not respond within ${timeoutMs}ms`);
}

function startPreviewServer() {
  const proc = spawn(
    'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT)],
    {
      cwd: ROOT,
      stdio: 'ignore',
      env: process.env,
    },
  );
  return proc;
}

function measureBundleAssets() {
  const assetsDir = path.join(ROOT, 'dist/assets');
  const files = fs.readdirSync(assetsDir);
  const jsAssets = [];

  for (const file of files) {
    if (!file.endsWith('.js')) continue;
    const fullPath = path.join(assetsDir, file);
    const buf = fs.readFileSync(fullPath);
    const gzipBytes = zlib.gzipSync(buf).length;
    jsAssets.push({
      file: `assets/${file}`,
      rawBytes: buf.length,
      gzipBytes,
    });
  }

  return jsAssets;
}

async function runScalabilityBenchmark(browser) {
  const sizes = [1000, 10000, 25000, 50000];
  const results = [];

  for (const datasetSize of sizes) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    const t0 = performance.now();
    await page.goto(`${BASE_URL}/products?datasetSize=${datasetSize}`, {
      waitUntil: 'networkidle',
    });
    await page.getByText(`${datasetSize.toLocaleString()} products found`).waitFor();
    const initToRenderMs = Number((performance.now() - t0).toFixed(2));

    // Verify search correctness
    const searchInput = page.getByPlaceholder('Search name or SKU...');
    await searchInput.fill('ELC-00001');
    await page.getByText('1 product found').waitFor();
    const searchCorrect = await page.getByText('ELC-00001').isVisible();
    await page.getByRole('button', { name: 'Reset filters' }).click();
    await page.getByText(`${datasetSize.toLocaleString()} products found`).waitFor();

    // Verify category filter & pagination
    await page.getByLabel('Filter by category').selectOption('Electronics');
    await page.locator('tbody tr').first().waitFor();
    const filteredText = await page.locator('text=/products found/').textContent();
    await page.getByRole('button', { name: 'Next page' }).click();
    await page.locator('tbody tr').first().waitFor();

    const memoryBytes = await page.evaluate(() => {
      if (performance && 'memory' in performance) {
        return performance.memory.usedJSHeapSize;
      }
      return null;
    });

    results.push({
      datasetSize,
      seed: 42026,
      success: errors.length === 0 && searchCorrect,
      initToTableVisibleMs: initToRenderMs,
      filteredSummaryText: filteredText?.trim() ?? null,
      searchCorrect,
      usedJSHeapMB:
        memoryBytes !== null
          ? Number((memoryBytes / (1024 * 1024)).toFixed(2))
          : null,
      browserErrorCount: errors.length,
      errors,
    });

    await context.close();
  }

  return results;
}

async function runTableRenderingBenchmark(browser) {
  const configs = [
    { datasetSize: 1000, pageSize: 25 },
    { datasetSize: 1000, pageSize: 100 },
    { datasetSize: 50000, pageSize: 25 },
  ];
  const outputs = [];

  for (const cfg of configs) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();

    const navStart = performance.now();
    await page.goto(
      `${BASE_URL}/products?datasetSize=${cfg.datasetSize}&pageSize=${cfg.pageSize}`,
      { waitUntil: 'networkidle' },
    );
    await page.locator('tbody tr').first().waitFor();
    const initialLoadMs = Number((performance.now() - navStart).toFixed(2));

    const domSnapshot = await page.evaluate(() => ({
      mountedRows: document.querySelectorAll('tbody tr').length,
      totalDomNodes: document.querySelectorAll('*').length,
    }));

    // Warm-up pagination runs
    for (let i = 0; i < WARMUP_RUNS; i += 1) {
      const prevSku = await page
        .locator('tbody tr')
        .first()
        .locator('td')
        .nth(2)
        .textContent();
      await page.getByRole('button', { name: 'Next page' }).click();
      await page.waitForFunction(
        (prev) => {
          const cell = document.querySelector('tbody tr td:nth-child(3)');
          return cell && cell.textContent !== prev;
        },
        prevSku,
      );
    }

    // Reset to page 1
    await page.goto(
      `${BASE_URL}/products?datasetSize=${cfg.datasetSize}&pageSize=${cfg.pageSize}`,
      { waitUntil: 'networkidle' },
    );
    await page.locator('tbody tr').first().waitFor();

    const paginationLatencies = [];
    for (let i = 0; i < TRIALS; i += 1) {
      const goingNext = i % 2 === 0;
      const targetBtn = page.getByRole('button', {
        name: goingNext ? 'Next page' : 'Previous page',
      });
      const firstSkuBefore = await page
        .locator('tbody tr')
        .first()
        .locator('td')
        .nth(2)
        .textContent();
      const t0 = performance.now();
      await targetBtn.click();
      await page.waitForFunction(
        (prev) => {
          const cell = document.querySelector('tbody tr td:nth-child(3)');
          return cell && cell.textContent !== prev;
        },
        firstSkuBefore,
      );
      paginationLatencies.push(performance.now() - t0);
    }

    outputs.push({
      datasetSize: cfg.datasetSize,
      pageSize: cfg.pageSize,
      initialLoadMs,
      mountedRows: domSnapshot.mountedRows,
      totalDomNodes: domSnapshot.totalDomNodes,
      paginationLatency: summarize(paginationLatencies),
    });

    await context.close();
  }

  return outputs;
}

async function runSearchEfficiencyBenchmark(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/products?datasetSize=1000`, {
    waitUntil: 'networkidle',
  });
  await page.getByText('1,000 products found').waitFor();

  const requestCounts = [];
  const latencies = [];
  let allCorrect = true;

  for (let trial = 0; trial < WARMUP_RUNS + TRIALS; trial += 1) {
    const skuNumber = String(trial * 6 + 1).padStart(5, '0');
    const queryText = `ELC-${skuNumber}`;
    let searchRequests = 0;
    const listener = (req) => {
      if (req.url().includes('/api/products?') && req.url().includes('search=')) {
        searchRequests += 1;
      }
    };
    page.on('request', listener);

    const input = page.getByPlaceholder('Search name or SKU...');
    await input.click();
    const t0 = performance.now();
    await input.pressSequentially(queryText, { delay: 40 });
    await page.getByText('1 product found').waitFor();
    const elapsed = performance.now() - t0;
    const isCorrect = await page.locator('tbody').getByText(queryText).isVisible();

    page.off('request', listener);

    if (trial >= WARMUP_RUNS) {
      requestCounts.push(searchRequests);
      latencies.push(elapsed);
      if (!isCorrect) allCorrect = false;
    }

    await page.getByRole('button', { name: 'Clear search' }).click();
    await page.getByText('1,000 products found').waitFor();
  }

  await context.close();

  return {
    datasetSize: 1000,
    queryPattern: 'ELC-00001..ELC-00133 (9 chars each, uncached)',
    keystrokeDelayMs: 40,
    debounced: false,
    allTrialsCorrect: allCorrect,
    requestsPerTrial: summarize(requestCounts),
    inputToResultsLatency: summarize(latencies),
  };
}

async function runBulkOperationsBenchmark(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/products?datasetSize=1000&pageSize=25`, {
    waitUntil: 'networkidle',
  });
  await page.getByText('1,000 products found').waitFor();

  const latencies = [];
  for (let trial = 0; trial < WARMUP_RUNS + TRIALS; trial += 1) {
    await page.getByLabel('Select all products on this page').check();
    await page.getByText('25 products selected').waitFor();

    const targetAction = trial % 2 === 0 ? 'Set Draft' : 'Set Active';
    const t0 = performance.now();
    await page.getByRole('button', { name: targetAction }).click();
    await page.getByText('25 products selected').waitFor({ state: 'detached' });
    const elapsed = performance.now() - t0;

    if (trial >= WARMUP_RUNS) {
      latencies.push(elapsed);
    }
  }

  // Verify dashboard summary consistency after bulk updates
  await page.getByRole('link', { name: 'Overview' }).click();
  await page.getByText('Total Products').waitFor();
  const totalVisible = await page.getByText('1,000').first().isVisible();

  await context.close();

  return {
    datasetSize: 1000,
    batchSize: 25,
    selectionModel: 'page-scoped',
    dashboardConsistentAfterBulk: totalVisible,
    bulkUpdateLatency: summarize(latencies),
  };
}

async function runBundleInspection(browser) {
  const distJsAssets = measureBundleAssets();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const loadedScripts = [];
  page.on('response', async (res) => {
    const url = res.url();
    if (url.includes('/assets/') && url.endsWith('.js')) {
      const headers = res.headers();
      const body = await res.body().catch(() => Buffer.alloc(0));
      loadedScripts.push({
        url: new URL(url).pathname,
        rawBytes: body.length,
        contentLengthHeader: headers['content-length']
          ? Number(headers['content-length'])
          : null,
      });
    }
  });

  await page.goto(`${BASE_URL}/products`, { waitUntil: 'networkidle' });
  await context.close();

  const totalDistRawBytes = distJsAssets.reduce((sum, a) => sum + a.rawBytes, 0);
  const totalDistGzipBytes = distJsAssets.reduce(
    (sum, a) => sum + a.gzipBytes,
    0,
  );
  const initialRouteRawBytes = loadedScripts.reduce(
    (sum, s) => sum + s.rawBytes,
    0,
  );

  return {
    distJsAssets,
    totalDistRawBytes,
    totalDistGzipBytes,
    initialProductsRouteChunks: loadedScripts,
    initialProductsRouteRawBytes: initialRouteRawBytes,
    initialProductsRouteChunkCount: loadedScripts.length,
    note: 'Baseline build has no route-based code splitting; MSW browser worker and Faker.js are bundled with the client demo.',
  };
}

async function main() {
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  const server = startPreviewServer();

  try {
    await waitForServer(BASE_URL);
    const browser = await chromium.launch({ headless: true });

    const metadata = {
      timestamp: new Date().toISOString(),
      os: `${os.type()} ${os.release()} (${os.arch()})`,
      cpu: os.cpus()[0]?.model ?? 'unknown',
      cpuCores: os.cpus().length,
      totalMemoryGB: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
      nodeVersion: process.version,
      browserVersion: `Chromium ${browser.version()}`,
      viewport: '1440x900',
      simulatedMswLatencyMs: 60,
      seed: 42026,
      trialsPerLatencyBenchmark: TRIALS,
      warmupRuns: WARMUP_RUNS,
    };

    console.log('Running Benchmark D (Bundle inspection)...');
    const bundle = await runBundleInspection(browser);

    console.log('Running Benchmark A (Dataset scalability)...');
    const scalability = await runScalabilityBenchmark(browser);

    console.log('Running Benchmark B (Table rendering)...');
    const tableRendering = await runTableRenderingBenchmark(browser);

    console.log('Running Benchmark C (Search efficiency)...');
    const searchEfficiency = await runSearchEfficiencyBenchmark(browser);

    console.log('Running Benchmark F (Bulk operations)...');
    const bulkOperations = await runBulkOperationsBenchmark(browser);

    await browser.close();

    const report = {
      metadata,
      benchmarks: {
        scalability,
        tableRendering,
        searchEfficiency,
        bundle,
        bulkOperations,
      },
    };

    const jsonOut = path.join(RESULTS_DIR, 'baseline-benchmarks.json');
    fs.writeFileSync(jsonOut, JSON.stringify(report, null, 2));

    // Also emit CSV summary for tabular evidence
    const csvRows = [
      'benchmark,workload,metric,value,unit',
      ...scalability.map(
        (s) =>
          `scalability,${s.datasetSize}_products,initToTableVisibleMs,${s.initToTableVisibleMs},ms`,
      ),
      ...tableRendering.map(
        (t) =>
          `tableRendering,${t.datasetSize}_pageSize_${t.pageSize},paginationMedianMs,${t.paginationLatency.medianMs},ms`,
      ),
      ...tableRendering.map(
        (t) =>
          `tableRendering,${t.datasetSize}_pageSize_${t.pageSize},paginationP95Ms,${t.paginationLatency.p95Ms},ms`,
      ),
      `searchEfficiency,1000_products_9char_sku,requestsMedian,${searchEfficiency.requestsPerTrial.medianMs},requests`,
      `searchEfficiency,1000_products_9char_sku,latencyMedianMs,${searchEfficiency.inputToResultsLatency.medianMs},ms`,
      `searchEfficiency,1000_products_9char_sku,latencyP95Ms,${searchEfficiency.inputToResultsLatency.p95Ms},ms`,
      `bundle,initial_products_route,rawBytes,${bundle.initialProductsRouteRawBytes},bytes`,
      `bundle,dist_total_js,gzipBytes,${bundle.totalDistGzipBytes},bytes`,
      `bulkOperations,1000_products_batch_25,latencyMedianMs,${bulkOperations.bulkUpdateLatency.medianMs},ms`,
      `bulkOperations,1000_products_batch_25,latencyP95Ms,${bulkOperations.bulkUpdateLatency.p95Ms},ms`,
    ];

    fs.writeFileSync(
      path.join(RESULTS_DIR, 'baseline-summary.csv'),
      `${csvRows.join('\n')}\n`,
    );

    console.log(`Baseline benchmarks saved to ${jsonOut}`);
  } finally {
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
