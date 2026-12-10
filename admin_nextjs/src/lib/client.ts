'use client';
/** Browser-side call through the cookie-aware proxy. Returns unwrapped `data`. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/admin/${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (res.status === 401) {
    window.location.href = '/api/auth/refresh';
    throw new Error('Session expired');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const rawMsg = json?.error?.message ?? json?.message;
    const msg = Array.isArray(rawMsg) ? rawMsg.join(', ') : rawMsg;
    throw new Error(msg ?? `Request failed (${res.status})`);
  }
  return (json.data ?? json) as T;
}
