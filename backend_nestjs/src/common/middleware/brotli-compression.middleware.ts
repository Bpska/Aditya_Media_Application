import { brotliCompressSync, constants as zlibConstants, gzipSync } from 'node:zlib';
import type { NextFunction, Request, Response } from 'express';

const COMPRESSIBLE_CONTENT_TYPE =
  /^(?:application\/(?:json|problem\+json|javascript|xml)|text\/(?:html|plain|css|csv|xml)|image\/svg\+xml)/i;
const MIN_COMPRESS_BYTES = 1024;

/**
 * High-speed Brotli (`br`, quality 4) + Gzip fallback HTTP compression middleware (#3).
 * Compresses JSON/text payloads >= 1 KB without adding external C++ dependencies,
 * while skipping binary media streams and setting `Vary: Accept-Encoding`.
 */
export function brotliCompressionMiddleware(req: Request, res: Response, next: NextFunction) {
  const acceptEncoding = req.headers['accept-encoding'];
  if (!acceptEncoding || typeof acceptEncoding !== 'string' || req.method === 'HEAD') {
    return next();
  }

  const supportsBr = /\bbr\b/i.test(acceptEncoding);
  const supportsGzip = /\bgzip\b/i.test(acceptEncoding);
  if (!supportsBr && !supportsGzip) {
    return next();
  }

  const originalSend = res.send.bind(res);
  res.send = ((body?: unknown): Response => {
    if (res.headersSent || res.getHeader('Content-Encoding')) {
      return originalSend(body);
    }

    const existingVary = String(res.getHeader('Vary') ?? '');
    if (!/\bAccept-Encoding\b/i.test(existingVary)) {
      res.setHeader('Vary', existingVary ? `${existingVary}, Accept-Encoding` : 'Accept-Encoding');
    }

    let rawBuffer: Buffer | null = null;
    if (Buffer.isBuffer(body)) {
      rawBuffer = body;
    } else if (typeof body === 'string') {
      rawBuffer = Buffer.from(body, 'utf8');
    } else if (body !== null && typeof body === 'object') {
      if (!res.getHeader('Content-Type')) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      rawBuffer = Buffer.from(JSON.stringify(body), 'utf8');
    }

    const contentType = String(res.getHeader('Content-Type') ?? 'application/json');
    if (
      !rawBuffer ||
      rawBuffer.byteLength < MIN_COMPRESS_BYTES ||
      !COMPRESSIBLE_CONTENT_TYPE.test(contentType)
    ) {
      return originalSend(body);
    }

    try {
      const compressed = supportsBr
        ? brotliCompressSync(rawBuffer, {
            params: {
              [zlibConstants.BROTLI_PARAM_QUALITY]: 4,
              [zlibConstants.BROTLI_PARAM_SIZE_HINT]: rawBuffer.byteLength,
            },
          })
        : gzipSync(rawBuffer, { level: 6 });

      if (compressed.byteLength < rawBuffer.byteLength) {
        res.setHeader('Content-Encoding', supportsBr ? 'br' : 'gzip');
        res.setHeader('Content-Length', String(compressed.byteLength));
        return originalSend(compressed);
      }
    } catch {
      // Fall back to uncompressed payload cleanly on any zlib error
    }

    return originalSend(body);
  }) as Response['send'];

  next();
}
