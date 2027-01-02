import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { CONVEYANCER_HOST_LIVE, isConveyancerAreaPath } from '@/lib/hosts';

const ROOT = 'homeverb.co.uk';

// Crawlers and scrapers that walk every postcode and every search URL. Each of those pages is different, so none can be stored,
// and each one costs database reads. Real visitors are not affected: only requests that name themselves as a bot or script,
// and only on these page spaces. Listings, agencies, areas, sold prices and guides stay open to everyone (they are in the sitemap).
const BOT_UA = /bot|crawl|spider|slurp|scrape|fetch|scan|python|curl|wget|httpclient|axios|okhttp|go-http|java\/|libwww|node-|headless|phantom|semrush|ahrefs|mj12|dotbot|petalbot|bytespider|gptbot|claudebot|ccbot|amazonbot|dataforseo|barkrowler/i;
// Search engines we want on the sold-price postcode pages (a few thousand hits a day). Everything else that names itself a bot is turned away there.
const SEARCH_BOT = /googlebot|google-inspectiontool|bingbot|applebot\/|duckduckbot/i;
const SEARCH_SPACES = ['/properties', '/estate-agents', '/commercial/properties', '/student', '/sold-prices', '/mortgage-brokers', '/conveyancers'];

// Browser protections. next.config.js and public/_headers cover API and file responses, but pages built on request go through here.
// The embeddable house-price widget (/embed/...) is meant to be framed by other sites, so it gets no frame rule.
function secure(res: NextResponse, path: string) {
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self), payment=()');
  res.headers.set('Strict-Transport-Security', 'max-age=31536000');
  if (!path.startsWith('/embed/')) res.headers.set('X-Frame-Options', 'SAMEORIGIN');
  return res;
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Professional areas live on their own addresses:
  //   agents.homeverb.co.uk  -> /dashboard (estate agents, universities)
  //   brokers.homeverb.co.uk -> /broker (mortgage brokers)
  // The public site (homeverb.co.uk) sends anyone who opens those paths to the right address,
  // so existing links, emails and payment returns keep working. Preview hosts (pages.dev, localhost) are left alone.
  const hostname = (request.headers.get('host') || '').toLowerCase().split(':')[0];
  const search = request.nextUrl.search;
  // The plain Cloudflare addresses (homeverb-app.pages.dev and the old homeverb.pages.dev) bypass the firewall rules on homeverb.co.uk,
  // and crawlers were reaching them directly. Send everything there to the real site (API paths are left alone).
  if ((hostname === 'homeverb-app.pages.dev' || hostname === 'homeverb.pages.dev') && !path.startsWith('/api/')) {
    return NextResponse.redirect(`https://${ROOT}${path}${search}`, 308);
  }
  const onMain = hostname === ROOT || hostname === `www.${ROOT}`;
  const sub = hostname.startsWith('agents.') ? 'agents' : hostname.startsWith('brokers.') ? 'brokers' : null;
  const onConv = hostname.startsWith('conveyancers.');
  const convPath = isConveyancerAreaPath(path);
  const owner = path === '/dashboard' || path.startsWith('/dashboard/') ? 'agents' : path === '/broker' || path.startsWith('/broker/') ? 'brokers' : null;

  // Conveyancers: their sign-in, join and claim pages live on conveyancers.homeverb.co.uk (the public directory stays on the main site)
  if (CONVEYANCER_HOST_LIVE && onMain && convPath) return NextResponse.redirect(`https://conveyancers.${ROOT}${path}${search}`, 307);
  if (onConv) {
    const rewriteTo = (to: string, q?: string) => {
      const url = request.nextUrl.clone();
      url.pathname = to;
      if (q !== undefined) url.search = q;
      return NextResponse.rewrite(url);
    };
    if (path === '/') return NextResponse.redirect(`https://${hostname}/conveyancers/manage`, 307);
    if (path === '/login') return rewriteTo('/login', request.nextUrl.searchParams.get('redirect') ? undefined : `?redirect=/conveyancers/manage${request.nextUrl.searchParams.get('error') ? `&error=${encodeURIComponent(request.nextUrl.searchParams.get('error')!)}` : ''}`);
    if (path === '/signup') return rewriteTo('/conveyancers/join');
    const isFile = /\.[a-z0-9]+$/i.test(path.split('/').pop() || '');
    if (!convPath && !isFile) return NextResponse.redirect(`https://${ROOT}${path}${search}`, 307);
  }

  if (onMain && owner) return NextResponse.redirect(`https://${owner}.${ROOT}${path}${search}`, 307);

  if (sub) {
    const home = sub === 'agents' ? '/dashboard' : '/broker/dashboard';
    const base = sub === 'agents' ? '/dashboard' : '/broker';
    const rewriteTo = (to: string) => {
      const url = request.nextUrl.clone();
      url.pathname = to;
      return NextResponse.rewrite(url);
    };
    // The conveyancer sign-in is a different address; on these hosts /login means this area's own sign-in, so send conveyancers across
    if (path === '/login' && (request.nextUrl.searchParams.get('redirect') || '').startsWith('/conveyancers')) return NextResponse.redirect(CONVEYANCER_HOST_LIVE ? `https://conveyancers.${ROOT}/login${search}` : `https://${ROOT}${path}${search}`, 307);
    if (path === '/') return rewriteTo(home);
    if (path === '/login') return rewriteTo(`${base}/login`);
    if (path === '/signup') return rewriteTo(`${base}/signup`);
    if (owner && owner !== sub) return NextResponse.redirect(`https://${owner}.${ROOT}${path}${search}`, 307);
    const isFile = /\.[a-z0-9]+$/i.test(path.split('/').pop() || '');
    if (!owner && !isFile) return NextResponse.redirect(`https://${ROOT}${path}${search}`, 307);
  }

  const ua = request.headers.get('user-agent') || '';
  const soldPc = path.startsWith('/sold-prices/postcode/') || path.startsWith('/sold-prices/home/') || path.startsWith('/street/');
  if (soldPc && BOT_UA.test(ua) && !SEARCH_BOT.test(ua)) return new NextResponse('Automated crawling of this section is not allowed.', { status: 429, headers: { 'Retry-After': '86400', 'Cache-Control': 'public, max-age=3600' } });
  const heavy = path.startsWith('/postcode/') || (search.length > 1 && SEARCH_SPACES.some((p) => path === p || path === `${p}/`));
  if (heavy && (!ua || BOT_UA.test(ua))) return new NextResponse('Too many requests from automated clients. Use the sitemap for pages that can be crawled.', { status: 429, headers: { 'Retry-After': '86400', 'Cache-Control': 'public, max-age=3600' } });

  // Only the signed-in areas need a session check (it costs a call to the auth service).
  // Public pages skip it entirely, which is most of the traffic.
  const needsSession = ['/dashboard', '/admin', '/broker', '/account'].some((p) => path === p || path.startsWith(`${p}/`));
  if (!needsSession) return secure(NextResponse.next(), path);

  return secure(await updateSession(request), path);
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
