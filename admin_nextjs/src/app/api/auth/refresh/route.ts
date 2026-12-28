import { NextResponse, type NextRequest } from 'next/server';
import { API, getTokens, setSession } from '@/lib/session';
import { isStaff } from '@/lib/rbac';
import { publicRedirectUrl } from '@/lib/request-url';

export async function GET(req: NextRequest) {
  const { rt } = await getTokens();
  if (!rt) {
    return NextResponse.redirect(publicRedirectUrl(req, '/login'));
  }

  try {
    const res = await fetch(`${API}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rt }),
      cache: 'no-store',
    });
    if (!res.ok) {
      return NextResponse.redirect(publicRedirectUrl(req, '/login'));
    }
    const json = await res.json().catch(() => ({}));
    const d = json.data ?? json;
    if (!d?.accessToken || !d?.refreshToken || !d?.sessionExpiresAt || !isStaff(d?.user?.role)) {
      return NextResponse.redirect(publicRedirectUrl(req, '/login'));
    }
    await setSession(d, d.user);
    return NextResponse.redirect(publicRedirectUrl(req, '/overview'));
  } catch {
    return NextResponse.redirect(publicRedirectUrl(req, '/login'));
  }
}
