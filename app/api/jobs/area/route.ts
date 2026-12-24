export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { searchReed } from '@/lib/reed';

// Jobs around the middle of the map. Reed only searches by place name, so the point is turned into a town first.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const lat = Number(u.searchParams.get('lat'));
  const lng = Number(u.searchParams.get('lng'));
  const dist = Math.min(Math.max(parseInt(u.searchParams.get('dist') || '10') || 10, 3), 30);
  if (!(lat > 49 && lat < 61 && lng > -9 && lng < 2.5)) return NextResponse.json({ place: '', jobs: [], total: 0 }, { status: 400 });
  let place = '';
  try {
    const r = await fetch(`https://api.postcodes.io/postcodes?lon=${lng.toFixed(3)}&lat=${lat.toFixed(3)}&limit=1`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(3000) } as RequestInit);
    const j: any = await r.json();
    const x = j?.result?.[0];
    place = String(x?.admin_district || x?.parish || '').replace(/^(City of|London Borough of)\s+/i, '');
  } catch {}
  if (!place) return NextResponse.json({ place: '', jobs: [], total: 0 });
  const res = await searchReed({ location: place, distance: dist, take: 100 });
  return NextResponse.json({ place, ...(res || { jobs: [], total: 0 }) }, { headers: { 'Cache-Control': 'public, s-maxage=3600, max-age=600' } });
}
