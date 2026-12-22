import { NextResponse } from 'next/server';
import { API, clearSession, getTokens } from '@/lib/session';

export async function POST() {
  const { at, rt } = await getTokens();
  let status = 401;
  if (rt) {
    const res = await fetch(`${API}/auth/logout/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rt }),
    }).catch(() => null);
    status = res?.status ?? 503;
  }
  if (status === 401 && at) {
    const res = await fetch(`${API}/auth/logout`, {
      method: 'POST', headers: { Authorization: `Bearer ${at}` },
    }).catch(() => null);
    status = res?.status ?? 503;
  }
  await clearSession();
  if (status !== 401 && (status < 200 || status >= 300)) {
    return NextResponse.json({ message: 'This browser signed out. Server revocation could not be confirmed.' }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
