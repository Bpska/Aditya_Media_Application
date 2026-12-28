#!/usr/bin/env node
/**
 * Aditya Media Production Uptime & SLO Alerting Monitor (#30)
 *
 * Checks Backend API, Public Website, and Admin Panel health + latency SLOs
 * with exponential backoff retries before alerting via Webhook (Slack/Discord/PagerDuty)
 * or Console/Systemd exit code.
 *
 * Usage:
 *   node scripts/uptime-monitor.mjs
 *   node scripts/uptime-monitor.mjs --watch=60
 *   ALERT_WEBHOOK_URL="https://hooks.slack.com/..." node scripts/uptime-monitor.mjs --watch=30
 */

const BASE_API = process.env.MONITOR_API_URL || 'https://api.adityamedia.in/api/v1/health';
const BASE_SITE = process.env.MONITOR_SITE_URL || 'https://adityamedia.in';
const BASE_ADMIN = process.env.MONITOR_ADMIN_URL || 'https://admin.adityamedia.in/login';
const WEBHOOK_URL = process.env.ALERT_WEBHOOK_URL || '';
const MAX_LATENCY_MS = Number(process.env.SLO_MAX_LATENCY_MS || 2500);

const TARGETS = [
  { name: 'Backend API Health', url: BASE_API, expectJsonOk: true },
  { name: 'Public Website', url: BASE_SITE, expectJsonOk: false },
  { name: 'Admin Panel', url: BASE_ADMIN, expectJsonOk: false },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function probeTarget(target) {
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const started = performance.now();
    try {
      const res = await fetch(target.url, {
        method: 'GET',
        headers: { 'User-Agent': 'AdityaMedia-UptimeMonitor/1.0', Accept: 'application/json,text/html' },
        signal: AbortSignal.timeout(6000),
      });
      const latencyMs = Math.round(performance.now() - started);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} (${res.statusText})`);
      }
      if (target.expectJsonOk) {
        const body = await res.json().catch(() => null);
        const status = body?.data?.status ?? body?.status;
        if (status && status !== 'ok') {
          throw new Error(`Health payload degraded: ${JSON.stringify(body)}`);
        }
      }
      return {
        name: target.name,
        url: target.url,
        ok: true,
        degradedLatency: latencyMs > MAX_LATENCY_MS,
        latencyMs,
        attempts: attempt + 1,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (attempt < 2) {
        await sleep(300 * 2 ** attempt);
      }
    }
  }
  return {
    name: target.name,
    url: target.url,
    ok: false,
    degradedLatency: false,
    latencyMs: null,
    attempts: 3,
    error: lastError || 'Unreachable',
  };
}

async function sendAlert(summaryText, failures) {
  console.error(`[ALERT] ${summaryText}`);
  if (!WEBHOOK_URL) return;
  try {
    await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: summaryText,
        content: summaryText,
        timestamp: new Date().toISOString(),
        failures,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    console.error('[ALERT_DELIVERY_FAILED]', err instanceof Error ? err.message : err);
  }
}

async function runCheckCycle() {
  const results = await Promise.all(TARGETS.map(probeTarget));
  const now = new Date().toISOString();
  const failures = [];

  for (const r of results) {
    if (!r.ok) {
      console.error(`[${now}] DOWN  | ${r.name} (${r.url}) -> ${r.error}`);
      failures.push(r);
    } else if (r.degradedLatency) {
      console.warn(`[${now}] SLOW  | ${r.name} (${r.url}) -> ${r.latencyMs}ms > SLO ${MAX_LATENCY_MS}ms`);
      failures.push({ ...r, error: `Latency ${r.latencyMs}ms exceeded ${MAX_LATENCY_MS}ms SLO` });
    } else {
      console.log(`[${now}] OK    | ${r.name} (${r.url}) -> ${r.latencyMs}ms`);
    }
  }

  if (failures.length > 0) {
    const summary = `Aditya Media Uptime Alert (${failures.length} issue${failures.length > 1 ? 's' : ''}): ${failures
      .map((f) => `${f.name}: ${f.error}`)
      .join(' | ')}`;
    await sendAlert(summary, failures);
    return false;
  }
  return true;
}

const watchArg = process.argv.find((a) => a.startsWith('--watch='));
if (watchArg) {
  const intervalSec = Math.max(10, Number(watchArg.split('=')[1]) || 60);
  console.log(`Starting continuous uptime monitor (interval: ${intervalSec}s, SLO: ${MAX_LATENCY_MS}ms)...`);
  await runCheckCycle();
  setInterval(runCheckCycle, intervalSec * 1000);
} else {
  const allHealthy = await runCheckCycle();
  process.exitCode = allHealthy ? 0 : 1;
}
