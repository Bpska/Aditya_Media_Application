/** Lazily enabled: only wires Sentry when SENTRY_DSN is set, so dev needs no account. */
export function initSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  const Sentry = require('@sentry/node');
  Sentry.init({ dsn, environment: process.env.NODE_ENV ?? 'development', tracesSampleRate: 0.1 });
}

export function captureException(err: unknown) {
  if (!process.env.SENTRY_DSN) return;
  require('@sentry/node').captureException(err);
}
