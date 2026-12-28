import type { NextRequest } from 'next/server';

/**
 * Resolves the external public origin for redirects behind a reverse proxy (Caddy / Nginx),
 * preventing Next.js from redirecting browsers to internal `http://localhost:3100/...` URLs.
 */
export function getPublicOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || req.headers.get('host')?.trim();
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const proto = forwardedProto || req.nextUrl.protocol.replace(/:$/, '') || 'https';

  if (host && !/[\s/\\@?#]/.test(host)) {
    return `${proto}://${host}`;
  }
  return req.nextUrl.origin;
}

export function publicRedirectUrl(req: NextRequest, path: string): URL {
  return new URL(path, getPublicOrigin(req));
}
