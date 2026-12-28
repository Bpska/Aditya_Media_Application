import { NextResponse, type NextRequest } from 'next/server';
import { API, getTokens } from '@/lib/session';
import { getPublicOrigin } from '@/lib/request-url';

/**
 * Browser -> this proxy -> NestJS. Tokens stay in httpOnly cookies and never
 * reach client JavaScript. This route is the trust boundary, so it is strict:
 * an allowlist of upstream path prefixes (never an open passthrough — an
 * open proxy here is an SSRF primitive against the backend's internal network),
 * a hard rejection of any traversal-looking segment, a request timeout so a
 * hung upstream can't pin a Next.js worker forever, and upstream response
 * headers are rebuilt from scratch rather than copied, so nothing like
 * `Set-Cookie` from the backend ever leaks to a path the browser didn't ask for.
 */
const ALLOWED_PREFIXES = [
  'admin', 'articles', 'categories', 'shorts', 'villages', 'astrology',
  'notifications', 'media', 'engagement', 'referral', 'social', 'legal', 'finance',
];
const FETCH_TIMEOUT_MS = 15_000;
const MAX_BODY_BYTES = 1_000_000; // 1 MB

function isPathSafe(path: string[]): boolean {
  if (path.length === 0) return false;
  for (const segment of path) {
    if (!segment) return false;
    // Reject literal and percent-encoded traversal/protocol attempts outright.
    if (segment.includes('..') || segment.includes('./') || segment.includes('\\')) return false;
    if (/%2e|%2f|%5c/i.test(segment)) return false;
    if (/^[a-z][a-z0-9+.-]*:/i.test(segment)) return false; // e.g. "http:", "file:"
  }
  return ALLOWED_PREFIXES.includes(path[0]);
}

function hasSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    return origin === getPublicOrigin(req);
  } catch {
    return false;
  }
}

async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  if (!isPathSafe(path)) {
    return NextResponse.json({ message: 'Not found' }, { status: 404 });
  }

  const { at } = await getTokens();
  if (!at) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  // CSRF (#13): state-mutating requests must originate from this exact host,
  // carry a safe Sec-Fetch-Site header, and include our custom X-Requested-With header.
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const fetchSite = req.headers.get('sec-fetch-site');
    const customHeader = req.headers.get('x-requested-with');
    if (
      !hasSameOrigin(req) ||
      (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') ||
      customHeader !== 'AdityaAdmin'
    ) {
      return NextResponse.json({ message: 'CSRF validation failed' }, { status: 403 });
    }
  }

  let body: string | undefined;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    body = await req.text();
    if (body.length > MAX_BODY_BYTES) {
      return NextResponse.json({ message: 'Request body too large' }, { status: 413 });
    }
  }

  const url = `${API}/${path.join('/')}${req.nextUrl.search}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: req.method,
      headers: { Authorization: `Bearer ${at}`, 'Content-Type': 'application/json' },
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (e) {
    const timedOut = e instanceof Error && e.name === 'TimeoutError';
    return NextResponse.json(
      { message: timedOut ? 'The server took too long to respond' : 'Upstream request failed' },
      { status: 504 },
    );
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (req.method === 'GET' && path.length === 3 && path[0] === 'media' && path[2] === 'image' &&
      res.ok && /^(image\/(?:jpeg|png|webp))(?:;|$)/i.test(contentType)) {
    return new NextResponse(await res.arrayBuffer(), {
      status: res.status,
      headers: { 'Content-Type': contentType, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=3600' },
    });
  }
  const text = await res.text();
  // Only the content type is forwarded — no upstream Set-Cookie, no other headers.
  return new NextResponse(text, { status: res.status, headers: { 'Content-Type': 'application/json' } });
}
export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
