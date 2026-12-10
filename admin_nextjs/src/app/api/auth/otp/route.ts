import { NextResponse } from 'next/server';
import { API } from '@/lib/session';

export async function POST(req: Request) {
  const { phone } = await req.json();
  const res = await fetch(`${API}/auth/otp/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const rawMsg = json?.error?.message ?? json?.message ?? 'Failed';
    const message = Array.isArray(rawMsg) ? rawMsg.join(', ') : rawMsg;
    return NextResponse.json({ message }, { status: res.status });
  }
  return NextResponse.json({ sent: true });
}
