import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

const ROOT = 'homeverb.co.uk';

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Professional areas live on their own addresses:
  //   agents.homeverb.co.uk  -> /dashboard (estate agents, universities)
  //   brokers.homeverb.co.uk -> /broker (mortgage brokers)
  // The public site (homeverb.co.uk) sends anyone who opens those paths to the right address,
  // so existing links, emails and payment returns keep working. Preview hosts (pages.dev, localhost) are left alone.
  const hostname = (request.headers.get('host') || '').toLowerCase().split(':')[0];
  const search = request.nextUrl.search;
  const onMain = hostname === ROOT || hostname === `www.${ROOT}`;
  const sub = hostname.startsWith('agents.') ? 'agents' : hostname.startsWith('brokers.') ? 'brokers' : null;
  const owner = path === '/dashboard' || path.startsWith('/dashboard/') ? 'agents' : path === '/broker' || path.startsWith('/broker/') ? 'brokers' : null;

  if (onMain && owner) return NextResponse.redirect(`https://${owner}.${ROOT}${path}${search}`, 307);

  if (sub) {
    const home = sub === 'agents' ? '/dashboard' : '/broker/dashboard';
    const base = sub === 'agents' ? '/dashboard' : '/broker';
    const rewriteTo = (to: string) => {
      const url = request.nextUrl.clone();
      url.pathname = to;
      return NextResponse.rewrite(url);
    };
    if (path === '/') return rewriteTo(home);
    if (path === '/login') return rewriteTo(`${base}/login`);
    if (path === '/signup') return rewriteTo(`${base}/signup`);
    if (owner && owner !== sub) return NextResponse.redirect(`https://${owner}.${ROOT}${path}${search}`, 307);
    const isFile = /\.[a-z0-9]+$/i.test(path.split('/').pop() || '');
    if (!owner && !isFile) return NextResponse.redirect(`https://${ROOT}${path}${search}`, 307);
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
