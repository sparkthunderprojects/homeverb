import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Allow public access to BOTH the broker login page and the broker dashboard view framework
  if (path === '/broker/login' || path === '/broker/dashboard') {
    return;
  }
  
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
     * - Skip broker login and broker dashboard paths from filtering
     */
    '/((?!api|_next/static|_next/image|favicon.ico|broker/login|broker/dashboard).*)',
  ],
};
