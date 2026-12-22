/** Lazily enabled: only wires Sentry when SENTRY_DSN is set, so dev needs no account. */
export function initSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Sentry = require('@sentry/node');
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    tracesSampleRate: 0.1,
    integrations: [
      Sentry.nativeNodeFetchIntegration({
        ignoreOutgoingRequests: (url: string) =>
          URL.parse(url)?.hostname === 'whatsapp.renflair.in',
      }),
    ],
  });
}

export function captureException(err: unknown) {
  if (!process.env.SENTRY_DSN) return;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@sentry/node').captureException(err);
}
