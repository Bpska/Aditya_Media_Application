'use client';

const inFlightGets = new Map<string, Promise<unknown>>();
const getCache = new Map<string, { expiresAt: number; value: unknown }>();
const RETRYABLE = new Set([408, 502, 503, 504]);

/**
 * Browser-side call through the cookie-aware proxy.
 * - Deduplicates concurrent identical GET requests (#4)
 * - Short 1.5s SWR cache for rapid tab switches (#1)
 * - Exponential backoff with jitter on transient upstream errors for GET (#23)
 * - Sends CSRF custom header `X-Requested-With: AdityaAdmin` on every request (#13)
 */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const isGet = method === 'GET';
  const key = `${method}:${path}`;

  if (!isGet) {
    // Any mutation invalidates cached GET responses immediately
    getCache.clear();
  } else {
    const hit = getCache.get(key);
    if (hit && hit.expiresAt > Date.now() && !init?.signal) {
      return hit.value as T;
    }
    const pending = inFlightGets.get(key);
    if (pending && !init?.signal) {
      return (await pending) as T;
    }
  }

  const run = async (): Promise<T> => {
    const maxAttempts = isGet ? 3 : 1;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const res = await fetch(`/api/admin/${path}`, {
          ...init,
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'AdityaAdmin',
            ...(init?.headers ?? {}),
          },
        });
        if (res.status === 401) {
          window.location.href = '/api/auth/refresh';
          throw new Error('Session expired');
        }
        if (isGet && RETRYABLE.has(res.status) && attempt < maxAttempts - 1) {
          const delay = 250 * 2 ** attempt + Math.floor(Math.random() * 100);
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          const rawMsg = json?.error?.message ?? json?.message;
          const msg = Array.isArray(rawMsg) ? rawMsg.join(', ') : rawMsg;
          throw new Error(msg ?? `Request failed (${res.status})`);
        }
        const unwrapped = (json.data ?? json) as T;
        if (isGet) {
          getCache.set(key, { expiresAt: Date.now() + 1500, value: unwrapped });
        }
        return unwrapped;
      } catch (err) {
        lastError = err as Error;
        if (!isGet || init?.signal?.aborted || attempt === maxAttempts - 1) {
          throw lastError;
        }
        const delay = 250 * 2 ** attempt + Math.floor(Math.random() * 100);
        await new Promise((r) => setTimeout(r, delay));
      }
    }
    throw lastError ?? new Error('Request failed');
  };

  if (!isGet || init?.signal) {
    return run();
  }
  const promise = run();
  inFlightGets.set(key, promise);
  try {
    return await promise;
  } finally {
    inFlightGets.delete(key);
  }
}
