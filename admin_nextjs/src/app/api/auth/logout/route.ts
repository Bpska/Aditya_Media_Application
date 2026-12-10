import { NextResponse } from 'next/server';
import { API, clearSession, getTokens } from '@/lib/session';

export async function POST() {
  const { at } = await getTokens();
  if (at) {
    await fetch(`${API}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${at}` } }).catch(() => {});
  }
  await clearSession();
  return NextResponse.json({ ok: true });
}
