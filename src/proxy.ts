import { NextResponse, type NextRequest } from 'next/server';
import { getRedirectPathByRole } from '@/lib/auth/login-service';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth/session';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (pathname === '/login') {
    if (session) {
      return NextResponse.redirect(
        new URL(getRedirectPathByRole(session.role), request.url)
      );
    }
    return NextResponse.next();
  }

  const protectedPrefix =
    pathname.startsWith('/admin')
      ? 'admin'
      : pathname.startsWith('/dosen')
        ? 'dosen'
        : pathname.startsWith('/mahasiswa')
          ? 'mahasiswa'
          : null;

  if (!protectedPrefix) {
    return NextResponse.next();
  }

  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (session.role !== protectedPrefix) {
    return NextResponse.redirect(
      new URL(getRedirectPathByRole(session.role), request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/login', '/admin/:path*', '/dosen/:path*', '/mahasiswa/:path*'],
};
