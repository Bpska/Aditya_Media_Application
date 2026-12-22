export const SERVER_API = process.env.API_BASE_URL ?? 'http://127.0.0.1:5100/api/v1';
export const PUBLIC_API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5100/api/v1';

export function mediaUrl(src?: string | null): string | null {
  if (!src) return null;
  const trimmed = src.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/media/')) {
    return `${PUBLIC_API.replace(/\/$/, '')}${trimmed}`;
  }
  if (trimmed.startsWith('/api/v1/media/')) {
    return `${PUBLIC_API.replace(/\/api\/v\d+\/?$/, '')}${trimmed}`;
  }
  return trimmed;
}

export async function apiGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${SERVER_API}${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as T;
  } catch {
    return null;
  }
}

export async function clientGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${PUBLIC_API}${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as T;
  } catch {
    return null;
  }
}
