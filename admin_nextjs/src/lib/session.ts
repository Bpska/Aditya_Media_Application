import { cookies } from 'next/headers';

export const API = process.env.API_BASE_URL ?? 'http://localhost:5100/api/v1';
const secure = process.env.COOKIE_SECURE === 'true';
const base = { httpOnly: true, sameSite: 'strict' as const, secure, path: '/' };

export type Tokens = { accessToken: string; refreshToken: string };
export type Me = { id: string; phone: string; role: string };

export async function setSession(t: Tokens, me: Me) {
  const c = await cookies();
  c.set('am_at', t.accessToken, { ...base, maxAge: 60 * 60 * 12 });
  c.set('am_rt', t.refreshToken, { ...base, maxAge: 60 * 60 * 24 * 30 });
  c.set('am_role', me.role, { ...base, maxAge: 60 * 60 * 12 });
}
export async function clearSession() {
  const c = await cookies();
  for (const k of ['am_at', 'am_rt', 'am_role']) c.delete(k);
}
export async function getTokens() {
  const c = await cookies();
  return { at: c.get('am_at')?.value, rt: c.get('am_rt')?.value, role: c.get('am_role')?.value };
}

/** Server-component fetch. On 401 sends the browser through /api/auth/refresh. */
export async function serverGet<T>(path: string): Promise<T> {
  const { at } = await getTokens();
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${at ?? ''}` },
    cache: 'no-store',
  });
  if (res.status === 401) {
    const { redirect } = await import('next/navigation');
    redirect('/api/auth/refresh');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const rawMsg = json?.error?.message ?? json?.message;
    const msg = Array.isArray(rawMsg) ? rawMsg.join(', ') : rawMsg;
    throw new Error(msg ?? `API ${res.status}`);
  }
  return (json.data ?? json) as T;
}
