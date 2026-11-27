import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import lighthouse from 'lighthouse';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 4175;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const RUNS = 3;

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

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

async function waitForUrl(url, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Wait for service
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Endpoint did not respond within ${timeoutMs}ms: ${url}`);
}

async function auditRoute(routePath, debugPort) {
  const url = `${BASE_URL}${routePath}`;
  const runs = [];

  for (let i = 0; i < RUNS; i += 1) {
    const runnerResult = await lighthouse(url, {
      port: debugPort,
      output: 'json',
      logLevel: 'error',
      formFactor: 'desktop',
      screenEmulation: {
        mobile: false,
        width: 1440,
        height: 900,
        deviceScaleFactor: 1,
        disabled: false,
      },
      throttlingMethod: 'provided',
      onlyCategories: ['performance', 'accessibility', 'best-practices'],
    });

    const lhr = runnerResult.lhr;
    const shiftElements =
      lhr.audits['layout-shift-elements']?.details?.items?.map((item) => ({
        node: item.node?.snippet ?? item.node?.nodeLabel ?? 'unknown',
        score: Number((item.score ?? 0).toFixed(4)),
      })) ?? [];

    runs.push({
      run: i + 1,
      performance: Math.round((lhr.categories.performance?.score ?? 0) * 100),
      accessibility: Math.round((lhr.categories.accessibility?.score ?? 0) * 100),
      bestPractices: Math.round(
        (lhr.categories['best-practices']?.score ?? 0) * 100,
      ),
      lcpMs: Number(
        (lhr.audits['largest-contentful-paint']?.numericValue ?? 0).toFixed(2),
      ),
      tbtMs: Number(
        (lhr.audits['total-blocking-time']?.numericValue ?? 0).toFixed(2),
      ),
      cls: Number(
        (lhr.audits['cumulative-layout-shift']?.numericValue ?? 0).toFixed(4),
      ),
      layoutShiftElements: shiftElements,
    });
  }

  return {
    route: routePath,
    runs,
    median: {
      performance: median(runs.map((r) => r.performance)),
      accessibility: median(runs.map((r) => r.accessibility)),
      bestPractices: median(runs.map((r) => r.bestPractices)),
      lcpMs: Number(median(runs.map((r) => r.lcpMs)).toFixed(2)),
      tbtMs: Number(median(runs.map((r) => r.tbtMs)).toFixed(2)),
      cls: Number(median(runs.map((r) => r.cls)).toFixed(4)),
    },
  };
}

async function main() {
  const stage = parseStage();
  const resultsDir = path.join(ROOT, 'benchmarks/results', stage);
  fs.mkdirSync(resultsDir, { recursive: true });

  const server = spawn(
    'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT)],
    { cwd: ROOT, stdio: 'ignore', env: process.env },
  );

  const debugPort = 9223;
  const browser = await chromium.launch({
    headless: true,
    args: [`--remote-debugging-port=${debugPort}`],
  });

  try {
    await waitForUrl(BASE_URL);
    await waitForUrl(`http://127.0.0.1:${debugPort}/json/version`, 15_000);

    const productsAudit = await auditRoute('/products', debugPort);
    const dashboardAudit = await auditRoute('/dashboard', debugPort);

    const output = {
      stage,
      gitCommit: getGitHead(),
      timestamp: new Date().toISOString(),
      browserVersion: `Chromium ${browser.version()}`,
      preset: 'desktop-1440x900-provided-throttling',
      runsPerRoute: RUNS,
      routes: {
        products: productsAudit,
        dashboard: dashboardAudit,
      },
    };

    const outPath = path.join(resultsDir, 'lighthouse-results.json');
    fs.writeFileSync(outPath, JSON.stringify(output, null, 2));
    console.log(`Lighthouse results saved to ${outPath}`);
  } finally {
    await browser.close();
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
