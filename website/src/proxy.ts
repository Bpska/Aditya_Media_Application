import { type NextRequest, NextResponse } from 'next/server';
import { isSiteLang, SITE_LANG_HEADER } from './lib/i18n';

export function proxy(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get('lang');
  if (!isSiteLang(lang) && !request.headers.has(SITE_LANG_HEADER)) {
    return NextResponse.next();
  }

  const headers = new Headers(request.headers);
  if (isSiteLang(lang)) {
    headers.set(SITE_LANG_HEADER, lang);
  } else {
    headers.delete(SITE_LANG_HEADER);
  }
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: '/((?!_next/|.*\\.[^/]+$).*)',
};
