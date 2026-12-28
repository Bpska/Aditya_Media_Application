jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/common', () => ({
  Injectable: () => () => undefined,
  BadRequestException: class extends Error {},
  ConflictException: class extends Error {},
}));
import { IdempotencyInterceptor } from './idempotency.interceptor';
import { of, lastValueFrom } from 'rxjs';
import type { ExecutionContext } from '@nestjs/common';

function fakeRedis() {
  const store = new Map<string, string>();
  return {
    get: async (k: string) => (store.has(k) ? JSON.parse(store.get(k)!) : null),
    set: async (k: string, v: unknown) => void store.set(k, JSON.stringify(v)),
    del: async (k: string) => void store.delete(k),
    client: {
      set: async (k: string, v: string, _ex: string, _ttl: number, _nx: string) => {
        if (store.has(k)) return null;
        store.set(k, v);
        return 'OK';
      },
    },
  };
}

function ctx(headers: Record<string, string>) {
  const res = {
    statusCode: 201,
    headers: {} as Record<string, string>,
    setHeader(k: string, v: string) {
      this.headers[k] = v;
    },
  };
  const req = {
    method: 'POST',
    originalUrl: '/api/v1/x',
    ip: '1.1.1.1',
    user: { id: 'u1' },
    headers,
  };
  return {
    res,
    context: {
      getType: () => 'http',
      switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
    } as unknown as ExecutionContext,
  };
}

describe('IdempotencyInterceptor', () => {
  it('executes once and replays the stored response for the same key', async () => {
    const interceptor = new IdempotencyInterceptor(fakeRedis() as never);
    const handler = jest.fn(() => of({ id: 1 }));

    const a = ctx({ 'idempotency-key': 'key-12345678' });
    const first = await lastValueFrom(interceptor.intercept(a.context, { handle: handler }));
    const b = ctx({ 'idempotency-key': 'key-12345678' });
    const second = await lastValueFrom(interceptor.intercept(b.context, { handle: handler }));

    expect(first).toEqual({ id: 1 });
    expect(second).toEqual({ id: 1 });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(b.res.headers['X-Idempotent-Replayed']).toBe('true');
  });

  it('passes through requests without a key', async () => {
    const interceptor = new IdempotencyInterceptor(fakeRedis() as never);
    const handler = jest.fn(() => of('x'));
    const c = ctx({});
    await lastValueFrom(interceptor.intercept(c.context, { handle: handler }));
    await lastValueFrom(interceptor.intercept(c.context, { handle: handler }));
    expect(handler).toHaveBeenCalledTimes(2);
  });
});
