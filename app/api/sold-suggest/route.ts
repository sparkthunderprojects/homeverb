export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { suggest } from '@/lib/sold-address';

// Predictive address search for sold prices. Reads the same R2 files as the sold-price pages (no database), and is cached for a day per query.
const BOT = /bot|crawl|spider|scrape|python|curl|wget|httpclient|axios|okhttp|go-http|java\/|libwww|node-|headless|phantom/i;

export async function GET(req: Request) {
  const ua = req.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return new NextResponse('Automated use of this search is not allowed.', { status: 429 });
  const q = (new URL(req.url).searchParams.get('q') || '').slice(0, 80);
  const res = await suggest(q);
  return NextResponse.json(res, { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } });
}
