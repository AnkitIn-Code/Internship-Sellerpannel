import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import zlib from 'node:zlib';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 4174;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const TRIALS = 20;
const WARMUP_RUNS = 3;

function parseArgs() {
  const args = process.argv.slice(2);
  let stage = 'phase-5';
  let only = null;
  for (const arg of args) {
    if (arg.startsWith('--stage=')) {
      stage = arg.slice('--stage='.length);
    } else if (arg.startsWith('--only=')) {
      only = new Set(arg.slice('--only='.length).split(','));
    }
  }
  return { stage, only };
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
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1,
  );
  return Number(sorted[idx].toFixed(2));
}

function summarizeMs(values) {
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

function summarizeCount(values) {
  if (values.length === 0) {
    return { trials: 0, median: null, p95: null, min: null, max: null };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  return {
    trials: values.length,
    median: Number(median.toFixed(2)),
    p95: percentile(sorted, 95),
    min: sorted[0],
    max: sorted[sorted.length - 1],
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
  return spawn(
    'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT)],
    {
      cwd: ROOT,
      stdio: 'ignore',
      env: process.env,
    },
  );
}

function measureDistJsAssets() {
  const assetsDir = path.join(ROOT, 'dist/assets');
  const files = fs.readdirSync(assetsDir);
  const jsAssets = [];
  for (const file of files) {
    if (!file.endsWith('.js')) continue;
    const fullPath = path.join(assetsDir, file);
    const buf = fs.readFileSync(fullPath);
    jsAssets.push({
      file: `assets/${file}`,
      rawBytes: buf.length,
      gzipBytes: zlib.gzipSync(buf).length,
    });
  }
  return jsAssets;
}

function getDiskGzipSize(pathname) {
  const rel = pathname.startsWith('/') ? pathname.slice(1) : pathname;
  const distPath = path.join(ROOT, 'dist', rel);
  if (!fs.existsSync(distPath)) return null;
  const buf = fs.readFileSync(distPath);
  return {
    rawBytes: buf.length,
    gzipBytes: zlib.gzipSync(buf).length,
  };
}

async function runScalabilityBenchmark(browser) {
  const sizes = [1000, 10000, 25000, 50000];
  const results = [];

  for (const datasetSize of sizes) {
    const expectedElectronicsCount = Math.ceil(datasetSize / 6);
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

    // Verify deterministic search correctness
    const searchInput = page.getByPlaceholder('Search name or SKU...');
    await searchInput.fill('ELC-00001');
    await page.getByText('1 product found').waitFor();
    const searchRowSku = await page
      .locator('tbody tr')
      .first()
      .locator('td')
      .nth(2)
      .textContent();
    const searchCorrect = searchRowSku?.trim() === 'ELC-00001';

    await page.getByRole('button', { name: 'Reset filters' }).click();
    await page.getByText(`${datasetSize.toLocaleString()} products found`).waitFor();

    // Verify category filtering waits for exact deterministic count & checks all rows + pagination
    await page.getByLabel('Filter by category').selectOption('Electronics');
    const expectedSummary = `${expectedElectronicsCount.toLocaleString()} products found`;
    await page.getByText(expectedSummary).waitFor();

    const page1Categories = await page
      .locator('tbody tr td:nth-child(4)')
      .allTextContents();
    const allPage1Electronics =
      page1Categories.length === 25 &&
      page1Categories.every((c) => c.trim() === 'Electronics');

    await page.getByRole('button', { name: 'Next page' }).click();
    await page.waitForFunction(
      (expectedTotal) => {
        const footer = document.body.innerText;
        return footer.includes(`Showing 26–50 of ${expectedTotal}`);
      },
      expectedElectronicsCount.toLocaleString(),
    );
    const page2Categories = await page
      .locator('tbody tr td:nth-child(4)')
      .allTextContents();
    const allPage2Electronics =
      page2Categories.length === 25 &&
      page2Categories.every((c) => c.trim() === 'Electronics');

    // Verify cross-page sorting correctness on the filtered Electronics subset
    await page.getByLabel('Sort products').selectOption('price:asc');
    await page.waitForFunction(
      (expectedTotal) =>
        document.body.innerText.includes(`Showing 1–25 of ${expectedTotal}`),
      expectedElectronicsCount.toLocaleString(),
    );
    const parsePrices = (arr) =>
      arr.map((s) => Number(s.replace(/[^0-9.]/g, '')));
    const ascPage1Prices = parsePrices(
      await page.locator('tbody tr td:nth-child(5)').allTextContents(),
    );
    await page.getByRole('button', { name: 'Next page' }).click();
    await page.waitForFunction(
      (expectedTotal) =>
        document.body.innerText.includes(`Showing 26–50 of ${expectedTotal}`),
      expectedElectronicsCount.toLocaleString(),
    );
    const ascPage2Prices = parsePrices(
      await page.locator('tbody tr td:nth-child(5)').allTextContents(),
    );

    const ascOrdered =
      ascPage1Prices.every((p, idx) => idx === 0 || ascPage1Prices[idx - 1] <= p) &&
      ascPage2Prices.every((p, idx) => idx === 0 || ascPage2Prices[idx - 1] <= p) &&
      ascPage1Prices[ascPage1Prices.length - 1] <= ascPage2Prices[0];

    await page.getByLabel('Sort products').selectOption('price:desc');
    await page.waitForFunction(
      (expectedTotal) =>
        document.body.innerText.includes(`Showing 1–25 of ${expectedTotal}`),
      expectedElectronicsCount.toLocaleString(),
    );
    const descPage1Prices = parsePrices(
      await page.locator('tbody tr td:nth-child(5)').allTextContents(),
    );
    const descOrdered =
      descPage1Prices.every((p, idx) => idx === 0 || descPage1Prices[idx - 1] >= p) &&
      descPage1Prices[0] >= ascPage2Prices[ascPage2Prices.length - 1];

    const memoryBytes = await page.evaluate(() => {
      if (performance && 'memory' in performance) {
        return performance.memory.usedJSHeapSize;
      }
      return null;
    });

    results.push({
      datasetSize,
      seed: 42026,
      success:
        errors.length === 0 &&
        searchCorrect &&
        allPage1Electronics &&
        allPage2Electronics &&
        ascOrdered &&
        descOrdered,
      initToTableVisibleMs: initToRenderMs,
      expectedElectronicsCount,
      filteredSummaryText: expectedSummary,
      categoryFilterVerified: allPage1Electronics && allPage2Electronics,
      sortingVerifiedCrossPage: ascOrdered && descOrdered,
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
      paginationLatency: summarizeMs(paginationLatencies),
    });

    await context.close();
  }

  return outputs;
}

async function runSearchWorkload(page, keystrokeDelayMs, skuOffsetStart) {
  const initiatedCounts = [];
  const completedCounts = [];
  const cancelledCounts = [];
  const firstKeyLatencies = [];
  const lastKeyLatencies = [];
  let allCorrect = true;

  for (let trial = 0; trial < WARMUP_RUNS + TRIALS; trial += 1) {
    await page.goto(`${BASE_URL}/products?datasetSize=1000`, {
      waitUntil: 'networkidle',
    });
    await page.getByText('1,000 products found').waitFor();
    await page.waitForTimeout(100);

    const skuNumber = String((skuOffsetStart + trial) * 6 + 1).padStart(5, '0');
    const queryText = `ELC-${skuNumber}`;

    let initiated = 0;
    let completed = 0;
    let cancelled = 0;

    const onRequest = (req) => {
      if (req.url().includes('/api/products?') && req.url().includes('search=')) {
        initiated += 1;
      }
    };
    const onResponse = (res) => {
      if (res.url().includes('/api/products?') && res.url().includes('search=')) {
        completed += 1;
      }
    };
    const onFailed = (req) => {
      if (req.url().includes('/api/products?') && req.url().includes('search=')) {
        cancelled += 1;
      }
    };

    page.on('request', onRequest);
    page.on('response', onResponse);
    page.on('requestfailed', onFailed);

    const input = page.getByPlaceholder('Search name or SKU...');
    await input.click();

    const firstKeyTime = performance.now();
    await input.pressSequentially(queryText, { delay: keystrokeDelayMs });
    const lastKeyTime = performance.now();

    try {
      await page.waitForFunction(
        (sku) =>
          document.body.innerText.includes('1 product found') &&
          Boolean(document.querySelector('tbody')?.innerText.includes(sku)),
        queryText,
        { polling: 'raf', timeout: 10_000 },
      );
    } catch (err) {
      const val = await input.inputValue();
      const summary = await page.locator('text=/product.*found/').textContent().catch(() => 'none');
      throw new Error(
        `Search timeout on delay=${keystrokeDelayMs} trial=${trial} query=${queryText} inputValue=${val} url=${page.url()} summary=${summary}: ${err.message}`,
      );
    }
    const resolvedTime = performance.now();

    const rowSku = await page
      .locator('tbody tr')
      .first()
      .locator('td')
      .nth(2)
      .textContent();
    const isCorrect = rowSku?.trim() === queryText;

    // Give any in-flight cancelled requests a brief tick to settle before detaching listeners
    await page.waitForTimeout(20);

    page.off('request', onRequest);
    page.off('response', onResponse);
    page.off('requestfailed', onFailed);

    if (trial >= WARMUP_RUNS) {
      initiatedCounts.push(initiated);
      completedCounts.push(completed);
      cancelledCounts.push(cancelled);
      firstKeyLatencies.push(resolvedTime - firstKeyTime);
      lastKeyLatencies.push(resolvedTime - lastKeyTime);
      if (!isCorrect) allCorrect = false;
    }
  }

  return {
    keystrokeDelayMs,
    queryPattern: '9-character unique SKUs (uncached)',
    allTrialsCorrect: allCorrect,
    requestsInitiated: summarizeCount(initiatedCounts),
    requestsCompleted: summarizeCount(completedCounts),
    requestsCancelled: summarizeCount(cancelledCounts),
    firstKeystrokeToResultsLatency: summarizeMs(firstKeyLatencies),
    lastKeystrokeToResultsLatency: summarizeMs(lastKeyLatencies),
  };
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

  const rapidTyping = await runSearchWorkload(page, 40, 0);
  const realisticTyping = await runSearchWorkload(page, 150, WARMUP_RUNS + TRIALS);

  await context.close();

  return {
    datasetSize: 1000,
    rapidTyping,
    realisticTyping,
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

  await page.getByRole('link', { name: 'Overview' }).click();
  await page.getByRole('heading', { name: 'Business Overview' }).waitFor();
  await page.getByRole('tab', { name: 'Inventory', exact: true }).click();
  await page.getByText('Total Products').waitFor();
  const totalVisible = await page
    .getByRole('region', { name: 'Inventory summary' })
    .getByText('1,000')
    .isVisible();

  await context.close();

  return {
    datasetSize: 1000,
    batchSize: 25,
    selectionModel: 'page-scoped',
    dashboardConsistentAfterBulk: totalVisible,
    bulkUpdateLatency: summarizeMs(latencies),
  };
}

async function runBundleInspection(browser) {
  const distJsAssets = measureDistJsAssets();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const loadedResources = [];
  page.on('response', async (res) => {
    const url = new URL(res.url());
    if (url.pathname.startsWith('/api/')) return;
    const body = await res.body().catch(() => Buffer.alloc(0));
    const diskSizes = getDiskGzipSize(url.pathname);
    loadedResources.push({
      pathname: url.pathname,
      resourceType: res.request().resourceType(),
      rawBytes: diskSizes ? diskSizes.rawBytes : body.length,
      gzipBytes: diskSizes ? diskSizes.gzipBytes : zlib.gzipSync(body).length,
    });
  });

  const t0 = performance.now();
  await page.goto(`${BASE_URL}/products`, { waitUntil: 'networkidle' });
  await page.locator('tbody tr').first().waitFor();
  const initialTableAvailableMs = Number((performance.now() - t0).toFixed(2));

  const initialJsChunks = loadedResources.filter(
    (r) => r.pathname.startsWith('/assets/') && r.pathname.endsWith('.js'),
  );
  const initialRouteJsRawBytes = initialJsChunks.reduce(
    (sum, s) => sum + s.rawBytes,
    0,
  );
  const initialRouteJsGzipBytes = initialJsChunks.reduce(
    (sum, s) => sum + s.gzipBytes,
    0,
  );
  const totalInitialAssetBytes = loadedResources.reduce(
    (sum, r) => sum + r.rawBytes,
    0,
  );
  const totalInitialAssetGzipBytes = loadedResources.reduce(
    (sum, r) => sum + r.gzipBytes,
    0,
  );

  // Measure first navigation to other routes (for lazy-loading comparison)
  const routeNavTimings = {};
  const navBeforeDashboard = loadedResources.length;
  const d0 = performance.now();
  await page.getByRole('link', { name: 'Overview' }).click();
  await page.getByRole('heading', { name: 'Business Overview' }).waitFor();
  await page.getByRole('tab', { name: 'Inventory', exact: true }).click();
  await page.getByText('Total Products').waitFor();
  routeNavTimings.dashboardMs = Number((performance.now() - d0).toFixed(2));
  routeNavTimings.dashboardNewJsChunks = loadedResources
    .slice(navBeforeDashboard)
    .filter((r) => r.pathname.endsWith('.js'));

  const navBeforeCreate = loadedResources.length;
  await page.getByRole('link', { name: 'Products', exact: true }).click();
  await page.getByRole('heading', { name: 'Products' }).waitFor();
  const c0 = performance.now();
  await page.getByRole('link', { name: 'Add Product' }).click();
  await page.getByRole('heading', { name: 'Create Product' }).waitFor();
  routeNavTimings.createProductMs = Number((performance.now() - c0).toFixed(2));
  routeNavTimings.createProductNewJsChunks = loadedResources
    .slice(navBeforeCreate)
    .filter((r) => r.pathname.endsWith('.js'));

  await context.close();

  const totalDistRawBytes = distJsAssets.reduce((sum, a) => sum + a.rawBytes, 0);
  const totalDistGzipBytes = distJsAssets.reduce(
    (sum, a) => sum + a.gzipBytes,
    0,
  );

  return {
    distJsAssets,
    totalDistRawBytes,
    totalDistGzipBytes,
    initialProductsRouteJsChunks: initialJsChunks,
    initialProductsRouteJsChunkCount: initialJsChunks.length,
    initialProductsRouteJsRawBytes: initialRouteJsRawBytes,
    initialProductsRouteJsGzipBytes: initialRouteJsGzipBytes,
    initialAllAssets: loadedResources,
    totalInitialAssetBytes,
    totalInitialAssetGzipBytes,
    initialTableAvailableMs,
    routeNavTimings,
  };
}

async function main() {
  const { stage, only } = parseArgs();
  const resultsDir = path.join(ROOT, 'benchmarks/results', stage);
  fs.mkdirSync(resultsDir, { recursive: true });

  const server = startPreviewServer();
  const shouldRun = (name) => !only || only.has(name);

  try {
    await waitForServer(BASE_URL);
    const browser = await chromium.launch({ headless: true });

    const metadata = {
      stage,
      gitCommit: getGitHead(),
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

    const benchmarks = {};

    if (shouldRun('bundle')) {
      console.log(`[${stage}] Running Benchmark D (Bundle & assets)...`);
      benchmarks.bundle = await runBundleInspection(browser);
    }
    if (shouldRun('scalability')) {
      console.log(`[${stage}] Running Benchmark A (Dataset scalability)...`);
      benchmarks.scalability = await runScalabilityBenchmark(browser);
    }
    if (shouldRun('table')) {
      console.log(`[${stage}] Running Benchmark B (Table rendering)...`);
      benchmarks.tableRendering = await runTableRenderingBenchmark(browser);
    }
    if (shouldRun('search')) {
      console.log(`[${stage}] Running Benchmark C (Search efficiency)...`);
      benchmarks.searchEfficiency = await runSearchEfficiencyBenchmark(browser);
    }
    if (shouldRun('bulk')) {
      console.log(`[${stage}] Running Benchmark F (Bulk operations)...`);
      benchmarks.bulkOperations = await runBulkOperationsBenchmark(browser);
    }

    await browser.close();

    const jsonOut = path.join(resultsDir, 'benchmarks.json');
    let existingBenchmarks = {};
    if (only && fs.existsSync(jsonOut)) {
      try {
        existingBenchmarks =
          JSON.parse(fs.readFileSync(jsonOut, 'utf8')).benchmarks ?? {};
      } catch {
        existingBenchmarks = {};
      }
    }
    const mergedBenchmarks = { ...existingBenchmarks, ...benchmarks };
    const report = { metadata, benchmarks: mergedBenchmarks };
    fs.writeFileSync(jsonOut, JSON.stringify(report, null, 2));

    const csvRows = ['benchmark,workload,metric,value,unit'];
    if (mergedBenchmarks.scalability) {
      for (const s of mergedBenchmarks.scalability) {
        csvRows.push(
          `scalability,${s.datasetSize}_products,initToTableVisibleMs,${s.initToTableVisibleMs},ms`,
        );
      }
    }
    if (mergedBenchmarks.tableRendering) {
      for (const t of mergedBenchmarks.tableRendering) {
        csvRows.push(
          `tableRendering,${t.datasetSize}_pageSize_${t.pageSize},paginationMedianMs,${t.paginationLatency.medianMs},ms`,
        );
        csvRows.push(
          `tableRendering,${t.datasetSize}_pageSize_${t.pageSize},paginationP95Ms,${t.paginationLatency.p95Ms},ms`,
        );
      }
    }
    if (mergedBenchmarks.searchEfficiency) {
      const r = mergedBenchmarks.searchEfficiency.rapidTyping;
      const slow = mergedBenchmarks.searchEfficiency.realisticTyping;
      csvRows.push(
        `searchEfficiency,rapid_40ms_9char,requestsInitiatedMedian,${r.requestsInitiated.median},requests`,
      );
      csvRows.push(
        `searchEfficiency,rapid_40ms_9char,firstKeyLatencyMedianMs,${r.firstKeystrokeToResultsLatency.medianMs},ms`,
      );
      csvRows.push(
        `searchEfficiency,rapid_40ms_9char,lastKeyLatencyMedianMs,${r.lastKeystrokeToResultsLatency.medianMs},ms`,
      );
      csvRows.push(
        `searchEfficiency,realistic_150ms_9char,requestsInitiatedMedian,${slow.requestsInitiated.median},requests`,
      );
      csvRows.push(
        `searchEfficiency,realistic_150ms_9char,firstKeyLatencyMedianMs,${slow.firstKeystrokeToResultsLatency.medianMs},ms`,
      );
      csvRows.push(
        `searchEfficiency,realistic_150ms_9char,lastKeyLatencyMedianMs,${slow.lastKeystrokeToResultsLatency.medianMs},ms`,
      );
    }
    if (mergedBenchmarks.bundle) {
      csvRows.push(
        `bundle,initial_products_route,jsRawBytes,${mergedBenchmarks.bundle.initialProductsRouteJsRawBytes},bytes`,
      );
      csvRows.push(
        `bundle,initial_products_route,jsGzipBytes,${mergedBenchmarks.bundle.initialProductsRouteJsGzipBytes},bytes`,
      );
      csvRows.push(
        `bundle,initial_products_route,totalAssetBytes,${mergedBenchmarks.bundle.totalInitialAssetBytes},bytes`,
      );
    }
    if (mergedBenchmarks.bulkOperations) {
      csvRows.push(
        `bulkOperations,1000_products_batch_25,latencyMedianMs,${mergedBenchmarks.bulkOperations.bulkUpdateLatency.medianMs},ms`,
      );
      csvRows.push(
        `bulkOperations,1000_products_batch_25,latencyP95Ms,${mergedBenchmarks.bulkOperations.bulkUpdateLatency.p95Ms},ms`,
      );
    }

    fs.writeFileSync(
      path.join(resultsDir, 'summary.csv'),
      `${csvRows.join('\n')}\n`,
    );

    console.log(`Benchmarks saved to ${jsonOut}`);
  } finally {
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
