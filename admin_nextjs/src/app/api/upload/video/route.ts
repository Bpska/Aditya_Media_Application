import http from 'node:http';
import https from 'node:https';
import { Readable } from 'node:stream';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import { NextResponse, type NextRequest } from 'next/server';
import { API, getTokens } from '@/lib/session';
import { isStaff } from '@/lib/rbac';
import { getPublicOrigin } from '@/lib/request-url';

const MAX_BYTES = 1024 * 1024 * 1024; // 1 GB

export const dynamic = 'force-dynamic';
export const maxDuration = 900;

function streamToBackend(
  req: NextRequest,
  targetUrl: string,
  token: string,
  contentType: string,
  contentLength: number,
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const url = new URL(targetUrl);
    const transport = url.protocol === 'https:' ? https : http;
    const host = url.hostname === 'localhost' ? '127.0.0.1' : url.hostname;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      'Content-Type': contentType,
    };
    if (contentLength > 0) {
      headers['Content-Length'] = String(contentLength);
    }

    const upstream = transport.request(
      {
        hostname: host,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: `${url.pathname}${url.search}`,
        method: 'POST',
        headers,
        timeout: 900_000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode ?? 500,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      },
    );

    upstream.on('timeout', () => {
      upstream.destroy(new Error('Video upload timed out.'));
    });
    upstream.on('error', reject);

    const nodeStream = Readable.fromWeb(req.body as unknown as WebReadableStream);
    nodeStream.on('error', (err) => upstream.destroy(err));
    nodeStream.pipe(upstream);
  });
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  const fetchSite = req.headers.get('sec-fetch-site');
  if (
    !origin ||
    origin !== getPublicOrigin(req) ||
    (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none')
  ) {
    return NextResponse.json({ message: 'CSRF validation failed' }, { status: 403 });
  }

  const { at, role } = await getTokens();
  if (!at || !isStaff(role)) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const contentLength = Number(req.headers.get('content-length') ?? 0);
  if (contentLength > MAX_BYTES + 2 * 1024 * 1024) {
    return NextResponse.json({ message: 'Video exceeds 1 GB limit' }, { status: 413 });
  }

  const contentType = req.headers.get('content-type');
  if (!contentType || !contentType.includes('multipart/form-data') || !req.body) {
    return NextResponse.json({ message: 'Expected multipart/form-data video upload' }, { status: 400 });
  }

  try {
    const { status, body } = await streamToBackend(
      req,
      `${API}/media/upload-video`,
      at,
      contentType,
      contentLength,
    );

    let json: Record<string, unknown> = {};
    try {
      json = JSON.parse(body || '{}');
    } catch {
      // Non-JSON upstream error
    }

    if (status < 200 || status >= 300) {
      const errObj = json?.error as { message?: string | string[] } | undefined;
      const msg = errObj?.message ?? (json?.message as string | string[] | undefined) ?? `Upload failed (${status})`;
      return NextResponse.json(
        { message: Array.isArray(msg) ? msg.join(', ') : msg },
        { status },
      );
    }

    return NextResponse.json(json.data ?? json);
  } catch (err) {
    return NextResponse.json(
      { message: (err as Error).message || 'Video upload failed' },
      { status: 500 },
    );
  }
}
