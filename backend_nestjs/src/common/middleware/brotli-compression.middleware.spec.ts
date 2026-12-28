import { createServer, request, type Server } from 'node:http';
import { brotliDecompressSync } from 'node:zlib';
import express from 'express';
import { brotliCompressionMiddleware } from './brotli-compression.middleware';

describe('brotliCompressionMiddleware (integration)', () => {
  let server: Server;
  let port: number;

  beforeAll(async () => {
    const app = express();
    app.use(brotliCompressionMiddleware);
    app.get('/big', (_req, res) => res.json({ data: 'a'.repeat(5000) }));
    app.get('/small', (_req, res) => res.json({ ok: true }));
    server = createServer(app);
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    port = (server.address() as { port: number }).port;
  });
  afterAll(() => new Promise<void>((r) => server.close(() => r())));

  const get = (path: string, enc: string) =>
    new Promise<{ headers: Record<string, unknown>; body: Buffer }>((resolve, reject) => {
      request({ host: '127.0.0.1', port, path, headers: { 'accept-encoding': enc } }, (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => resolve({ headers: res.headers, body: Buffer.concat(chunks) }));
      })
        .on('error', reject)
        .end();
    });

  it('serves Brotli for large JSON', async () => {
    const res = await get('/big', 'br, gzip');
    expect(res.headers['content-encoding']).toBe('br');
    expect(JSON.parse(brotliDecompressSync(res.body).toString()).data).toHaveLength(5000);
  });

  it('skips compression for tiny payloads', async () => {
    const res = await get('/small', 'br');
    expect(res.headers['content-encoding']).toBeUndefined();
  });
});
