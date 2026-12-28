#!/usr/bin/env node
/**
 * Aditya Media High-Concurrency Load & SLO Tester (#32)
 *
 * Benchmarks throughput (RPS), latency percentiles (p50, p90, p95, p99, max),
 * status distribution, and HTTP 503 backpressure behavior.
 *
 * Usage:
 *   node scripts/load-test.mjs https://api.adityamedia.in/api/v1/health --concurrency=50 --requests=1000
 *   node scripts/load-test.mjs http://127.0.0.1:5100/api/v1/health --concurrency=100 --requests=2000 --max-p95=250
 */

const args = process.argv.slice(2);
const targetUrl = args.find((a) => !a.startsWith('--')) || process.env.LOAD_TEST_URL || 'http://127.0.0.1:5100/api/v1/health';

function readNumFlag(name, fallback) {
  const found = args.find((a) => a.startsWith(`--${name}=`));
  if (!found) return fallback;
  const parsed = Number(found.split('=')[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const concurrency = readNumFlag('concurrency', 50);
const totalRequests = readNumFlag('requests', 1000);
const maxP95Ms = readNumFlag('max-p95', 1500);
const maxErrorPct = Number(
  args.find((a) => a.startsWith('--max-error-pct='))?.split('=')[1] ?? 1,
);

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

async function runBenchmark() {
  console.log('==========================================================');
  console.log(' Aditya Media Load & Backpressure Benchmark');
  console.log('==========================================================');
  console.log(` Target URL    : ${targetUrl}`);
  console.log(` Concurrency   : ${concurrency} workers`);
  console.log(` Total Requests: ${totalRequests}`);
  console.log('----------------------------------------------------------');

  // Warm-up connection pool
  await Promise.allSettled(
    Array.from({ length: Math.min(10, concurrency) }, () =>
      fetch(targetUrl, { signal: AbortSignal.timeout(5000) }).then((r) => r.arrayBuffer()),
    ),
  );

  const latencies = [];
  const statusCounts = new Map();
  let issued = 0;
  let networkFailures = 0;
  let totalBytes = 0;

  const startedAt = performance.now();

  async function worker() {
    while (true) {
      const ticket = issued++;
      if (ticket >= totalRequests) break;
      const reqStart = performance.now();
      try {
        const res = await fetch(targetUrl, {
          headers: {
            Accept: 'application/json,text/html',
            'User-Agent': 'AdityaMedia-LoadTester/1.0',
          },
          signal: AbortSignal.timeout(8000),
        });
        const buf = await res.arrayBuffer();
        const elapsed = performance.now() - reqStart;
        latencies.push(elapsed);
        totalBytes += buf.byteLength;
        statusCounts.set(res.status, (statusCounts.get(res.status) || 0) + 1);
      } catch {
        const elapsed = performance.now() - reqStart;
        latencies.push(elapsed);
        networkFailures++;
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const totalElapsedSec = (performance.now() - startedAt) / 1000;

  latencies.sort((a, b) => a - b);
  const okCount = Array.from(statusCounts.entries())
    .filter(([code]) => code >= 200 && code < 400)
    .reduce((acc, [, count]) => acc + count, 0);
  const backpressureCount = statusCounts.get(503) || 0;
  const hardErrors = totalRequests - okCount - backpressureCount;
  const errorPct = (hardErrors / totalRequests) * 100;
  const rps = totalRequests / totalElapsedSec;

  const p50 = percentile(latencies, 50);
  const p90 = percentile(latencies, 90);
  const p95 = percentile(latencies, 95);
  const p99 = percentile(latencies, 99);
  const max = latencies[latencies.length - 1] || 0;

  console.log(` Completed in  : ${totalElapsedSec.toFixed(2)}s`);
  console.log(` Throughput    : ${rps.toFixed(1)} req/sec (${((totalBytes / 1024 / 1024) / totalElapsedSec).toFixed(2)} MB/s)`);
  console.log(` Latency p50   : ${p50.toFixed(2)} ms`);
  console.log(` Latency p90   : ${p90.toFixed(2)} ms`);
  console.log(` Latency p95   : ${p95.toFixed(2)} ms`);
  console.log(` Latency p99   : ${p99.toFixed(2)} ms`);
  console.log(` Latency max   : ${max.toFixed(2)} ms`);
  console.log(
    ` HTTP Statuses : ${
      Array.from(statusCounts.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join(', ') || 'none'
    }${networkFailures ? `, NET_ERR=${networkFailures}` : ''}`,
  );
  if (backpressureCount > 0) {
    console.log(` Backpressure  : ${backpressureCount} requests cleanly shed via HTTP 503 Retry-After`);
  }
  console.log('==========================================================');

  const passedSlo = p95 <= maxP95Ms && errorPct <= maxErrorPct;
  if (!passedSlo) {
    console.error(
      `[SLO FAILED] p95=${p95.toFixed(1)}ms (limit ${maxP95Ms}ms), errorPct=${errorPct.toFixed(2)}% (limit ${maxErrorPct}%)`,
    );
    process.exitCode = 1;
    return;
  }
  console.log(`[SLO PASSED] p95 <= ${maxP95Ms}ms and error rate <= ${maxErrorPct}%`);
}

await runBenchmark();
