import { NextResponse } from 'next/server';
import { API, setSession } from '@/lib/session';
import { isStaff } from '@/lib/rbac';

export async function POST(req: Request) {
  if (req.headers.get('content-type')?.split(';', 1)[0].trim() !== 'application/json') {
    return NextResponse.json({ message: 'Expected JSON' }, { status: 415 });
  }
  const body = await req.json().catch(() => null);
  const isChallenge = typeof body?.challengeId === 'string' && typeof body?.code === 'string';
  const isLogin = typeof body?.email === 'string' && typeof body?.password === 'string';
  if (!isChallenge && !isLogin) {
    return NextResponse.json({ message: 'Enter staff credentials or a verification code' }, { status: 400 });
  }

  const path = isChallenge ? 'auth/login/verify' : 'auth/login';
  const payload = isChallenge
    ? { challengeId: body.challengeId, code: body.code }
    : { email: body.email, password: body.password, staffOnly: true };
  const res = await fetch(`${API}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    cache: 'no-store',
  }).catch(() => null);
  if (!res) return NextResponse.json({ message: 'Sign-in service unavailable' }, { status: 503 });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = json?.error?.message ?? json?.message ?? 'Sign-in failed';
    const retryAfter = res.headers.get('retry-after');
    return NextResponse.json({ message: Array.isArray(message) ? message.join(', ') : message }, {
      status: res.status,
      headers: retryAfter ? { 'Retry-After': retryAfter } : undefined,
    });
  }
  const data = json.data ?? json;
  if (!isStaff(data.user?.role) || !data.accessToken || !data.refreshToken || !data.sessionExpiresAt) {
    return NextResponse.json({ message: 'This account has no admin access' }, { status: 403 });
  }
  await setSession(data, data.user);
  return NextResponse.json({ ok: true });
}
