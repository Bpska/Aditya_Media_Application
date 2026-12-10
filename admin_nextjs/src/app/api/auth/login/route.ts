import { NextResponse } from 'next/server';
import { API, setSession } from '@/lib/session';
import { isStaff } from '@/lib/rbac';

export async function POST(req: Request) {
  const body = (await req.json()) as {
    email?: string;
    password?: string;
    phone?: string;
    code?: string;
  };

  const isPasswordLogin = typeof body.email === 'string' && typeof body.password === 'string';
  const upstreamUrl = isPasswordLogin ? `${API}/auth/login` : `${API}/auth/otp/verify`;
  const payload = isPasswordLogin
    ? { email: body.email, password: body.password }
    : { phone: body.phone, code: body.code };

  const res = await fetch(upstreamUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      json?.error?.message ??
      json?.message ??
      (isPasswordLogin ? 'Invalid email or password' : 'Invalid code');
    return NextResponse.json({ message: Array.isArray(msg) ? msg.join(', ') : msg }, { status: 401 });
  }
  const d = json.data ?? json;
  // Only staff roles may enter the panel; normal app users are refused.
  if (!isStaff(d.user?.role)) {
    return NextResponse.json({ message: 'This account has no admin access' }, { status: 403 });
  }
  await setSession({ accessToken: d.accessToken, refreshToken: d.refreshToken }, d.user);
  return NextResponse.json({ ok: true, role: d.user.role });
}
