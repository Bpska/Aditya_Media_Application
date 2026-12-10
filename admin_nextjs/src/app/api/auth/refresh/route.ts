import { NextResponse, type NextRequest } from 'next/server';
import { API, clearSession, getTokens, setSession } from '@/lib/session';
import { isStaff } from '@/lib/rbac';

export async function GET(req: NextRequest) {
  const { rt } = await getTokens();
  // Guard against infinite /overview <-> /api/auth/refresh loops
  if (!rt || req.cookies.get('am_refresh_lock')?.value === '1') {
    await clearSession();
    return NextResponse.redirect(new URL('/login', req.url));
  }

  try {
    const res = await fetch(`${API}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rt }),
      cache: 'no-store',
    });
    if (!res.ok) {
      await clearSession();
      return NextResponse.redirect(new URL('/login', req.url));
    }
    const json = await res.json().catch(() => ({}));
    const d = json.data ?? json;
    if (!d?.accessToken || !d?.refreshToken || !isStaff(d?.user?.role)) {
      await clearSession();
      return NextResponse.redirect(new URL('/login', req.url));
    }
    await setSession({ accessToken: d.accessToken, refreshToken: d.refreshToken }, d.user);
    const out = NextResponse.redirect(new URL('/overview', req.url));
    out.cookies.set('am_refresh_lock', '1', { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 5 });
    return out;
  } catch {
    await clearSession();
    return NextResponse.redirect(new URL('/login', req.url));
  }
}
