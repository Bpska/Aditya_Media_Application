import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const WINDOW_SIZE = 2000;
const P95_ALERT_MS = Number(process.env.P95_ALERT_MS ?? 800);
const REQUEST_TIMEOUT_MS = Number(process.env.API_REQUEST_TIMEOUT_MS ?? 30_000);
const UPLOAD_TIMEOUT_MS = Number(process.env.API_UPLOAD_TIMEOUT_MS ?? 180_000);

const samples: number[] = [];
let cursor = 0;
let total = 0;
let errors5xx = 0;
let timeouts = 0;
const statusBuckets = new Map<string, number>();
const logger = new Logger('Metrics');

function record(ms: number, status: number) {
  if (samples.length < WINDOW_SIZE) samples.push(ms);
  else samples[cursor++ % WINDOW_SIZE] = ms;
  total++;
  if (status >= 500) errors5xx++;
  const bucket = `${Math.floor(status / 100)}xx`;
  statusBuckets.set(bucket, (statusBuckets.get(bucket) ?? 0) + 1);
}

function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}

export function latencySnapshot() {
  const sorted = [...samples].sort((a, b) => a - b);
  return {
    windowSamples: sorted.length,
    totalRequests: total,
    errors5xx,
    timeouts,
    status: Object.fromEntries(statusBuckets),
    p50Ms: +percentile(sorted, 50).toFixed(2),
    p95Ms: +percentile(sorted, 95).toFixed(2),
    p99Ms: +percentile(sorted, 99).toFixed(2),
    p95AlertThresholdMs: P95_ALERT_MS,
    p95Breached: sorted.length >= 50 && percentile(sorted, 95) > P95_ALERT_MS,
  };
}

/** Prometheus text exposition of P95 latency (#16). */
export function prometheusText(): string {
  const s = latencySnapshot();
  return [
    '# TYPE api_latency_p50_ms gauge',
    `api_latency_p50_ms ${s.p50Ms}`,
    '# TYPE api_latency_p95_ms gauge',
    `api_latency_p95_ms ${s.p95Ms}`,
    '# TYPE api_latency_p99_ms gauge',
    `api_latency_p99_ms ${s.p99Ms}`,
    '# TYPE api_requests_total counter',
    `api_requests_total ${s.totalRequests}`,
    '# TYPE api_errors_5xx_total counter',
    `api_errors_5xx_total ${s.errors5xx}`,
    '# TYPE api_timeouts_total counter',
    `api_timeouts_total ${s.timeouts}`,
    '',
  ].join('\n');
}

let lastAlertAt = 0;

/**
 * Records per-request latency for rolling P50/P95/P99 (#16) and enforces a hard
 * API timeout (#17): slow requests receive a clean 504 instead of hanging workers.
 */
export function metricsAndTimeoutMiddleware(req: Request, res: Response, next: NextFunction) {
  const started = process.hrtime.bigint();
  const isUpload = /\/(media|upload)/i.test(req.url ?? '') && req.method !== 'GET';
  const limit = isUpload ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS;

  const timer = setTimeout(() => {
    if (!res.headersSent) {
      timeouts++;
      res.status(504).json({
        success: false,
        error: { message: 'Request timed out, please retry' },
      });
    }
  }, limit);
  timer.unref();

  res.on('finish', () => {
    clearTimeout(timer);
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    if (!(req.url ?? '').includes('/health')) record(ms, res.statusCode);
    if (total % 200 === 0 && Date.now() - lastAlertAt > 60_000) {
      const snap = latencySnapshot();
      if (snap.p95Breached) {
        lastAlertAt = Date.now();
        logger.error(`P95 latency ${snap.p95Ms}ms exceeds SLO ${P95_ALERT_MS}ms`);
      }
    }
  });
  res.on('close', () => clearTimeout(timer));
  next();
}
