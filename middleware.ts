import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // agents.<domain>: the front door of the site is the agent dashboard
  const host = (request.headers.get('host') || '').toLowerCase();
  if (host.startsWith('agents.') && path === '/') {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.rewrite(url);
  }

  // brokers.<domain>: the front door of the site is the broker dashboard
  if (host.startsWith('brokers.') && path === '/') {
    const url = request.nextUrl.clone();
    url.pathname = '/broker/dashboard';
    return NextResponse.rewrite(url);
  }

  // Only the signed-in areas need a session check (it costs a call to the auth service).
  // Public pages skip it entirely, which is most of the traffic.
  const needsSession = ['/dashboard', '/admin', '/broker', '/account'].some((p) => path === p || path.startsWith(`${p}/`));
  if (!needsSession) return NextResponse.next();

  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
