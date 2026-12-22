import { NextResponse, type NextRequest } from 'next/server';
import { API, getTokens, setSession } from '@/lib/session';
import { isStaff } from '@/lib/rbac';

export async function GET(req: NextRequest) {
  const { rt } = await getTokens();
  if (!rt) {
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
      return NextResponse.redirect(new URL('/login', req.url));
    }
    const json = await res.json().catch(() => ({}));
    const d = json.data ?? json;
    if (!d?.accessToken || !d?.refreshToken || !d?.sessionExpiresAt || !isStaff(d?.user?.role)) {
      return NextResponse.redirect(new URL('/login', req.url));
    }
    await setSession(d, d.user);
    return NextResponse.redirect(new URL('/overview', req.url));
  } catch {
    return NextResponse.redirect(new URL('/login', req.url));
  }
}
