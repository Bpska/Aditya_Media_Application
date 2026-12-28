import { NextResponse, type NextRequest } from 'next/server';
import { can, areaOf, isStaff } from '@/lib/rbac';
import { publicRedirectUrl } from '@/lib/request-url';

const PUBLIC = ['/login', '/api/auth', '/manifest.webmanifest', '/sw.js', '/offline.html', '/icons'];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();

  const at = req.cookies.get('am_at')?.value;
  const rt = req.cookies.get('am_rt')?.value;
  const role = req.cookies.get('am_role')?.value;

  if ((!at && !rt) || !isStaff(role)) {
    return NextResponse.redirect(publicRedirectUrl(req, '/login'));
  }

  const area = areaOf(pathname);
  if (area && !can(role, area)) {
    // Only redirect to /overview when the user actually has access to it; otherwise /login.
    const fallback = can(role, 'overview') && pathname !== '/overview' ? '/overview' : '/login';
    return NextResponse.redirect(publicRedirectUrl(req, fallback));
  }
  if (pathname === '/') return NextResponse.redirect(publicRedirectUrl(req, '/overview'));
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api/upload|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)'],
};
