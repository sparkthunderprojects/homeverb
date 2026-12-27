export const runtime = 'edge';
import { NextResponse } from 'next/server';
import { geocodeUK } from '@/lib/property-utils';

const PROFILES: Record<string, string> = { walk: 'foot-walking', cycle: 'cycling-regular', drive: 'driving-car' };
const num = (v: string | undefined) => (v != null && v !== '' ? Number(v) : NaN);
const inUK = (lat: number, lng: number) => lat > 49.5 && lat < 61 && lng > -9 && lng < 2.5;
const r4 = (n: number) => Math.round(n * 1e4) / 1e4;

/**
 * Journey time and route between two places in the UK. Our server asks the routing service
 * so visitors stay on Homeverb. Answers are cached for a week to stay inside the free allowance.
 * GET ?from=<postcode | lat,lng>&to=<lat,lng>&mode=walk|cycle|drive&geometry=1
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const mode = u.searchParams.get('mode') || 'drive';
  const profile = PROFILES[mode];
  if (!profile) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const wantGeometry = u.searchParams.get('geometry') === '1';

  const [tlat, tlng] = (u.searchParams.get('to') || '').split(',').map(Number);
  if (!Number.isFinite(tlat) || !Number.isFinite(tlng) || !inUK(tlat, tlng)) return NextResponse.json({ error: 'Bad destination' }, { status: 400 });

  const fromRaw = (u.searchParams.get('from') || '').trim().slice(0, 60);
  let flat = NaN, flng = NaN;
  const ll = fromRaw.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (ll) { flat = Number(ll[1]); flng = Number(ll[2]); }
  else if (fromRaw.length >= 2) {
    const g = await geocodeUK(fromRaw);
    if (g) { flat = g.lat; flng = g.lng; }
  }
  if (!Number.isFinite(flat) || !inUK(flat, flng)) return NextResponse.json({ error: 'place' });

  let env: any;
  try { env = (globalThis as any)[Symbol.for('__cloudflare-request-context__')]?.env; } catch { env = null; }
  const key = (env && env.ORS_API_KEY) || process.env.ORS_API_KEY;
  if (!key) return NextResponse.json({ off: true });

  const cacheKey = new Request(`https://homeverb.co.uk/__route/${profile}/${r4(flat)},${r4(flng)}/${r4(tlat)},${r4(tlng)}`);
  const cache: Cache | undefined = (globalThis as any).caches?.default;
  let data: any = null;
  try { const hit = await cache?.match(cacheKey); if (hit) data = await hit.json(); } catch { /* ignore */ }

  if (!data) {
    try {
      const res = await fetch(`https://api.openrouteservice.org/v2/directions/${profile}/geojson`, {
        method: 'POST',
        headers: { Authorization: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ coordinates: [[flng, flat], [tlng, tlat]], instructions: true, units: 'm', language: 'en-gb' }),
      });
      if (res.status === 404 || res.status === 400) return NextResponse.json({ error: 'noroute' });
      if (!res.ok) return NextResponse.json({ error: 'busy' });
      const j: any = await res.json();
      const f = j?.features?.[0];
      const seg = f?.properties?.segments?.[0];
      if (!f || !seg) return NextResponse.json({ error: 'noroute' });
      data = {
        distance_m: Math.round(seg.distance),
        duration_s: Math.round(seg.duration),
        coords: (f.geometry?.coordinates || []).map((c: number[]) => [r4(c[1]), r4(c[0])]),
        steps: (seg.steps || []).map((s: any) => ({ t: String(s.instruction || ''), d: Math.round(s.distance || 0) })),
      };
      if (cache) {
        try {
          await cache.put(cacheKey, new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=604800' } }));
        } catch { /* ignore */ }
      }
    } catch {
      return NextResponse.json({ error: 'busy' });
    }
  }

  const out: any = { mode, distance_m: data.distance_m, duration_s: data.duration_s, from: { lat: flat, lng: flng } };
  if (wantGeometry) { out.coords = data.coords; out.steps = data.steps; }
  return NextResponse.json(out, { headers: { 'cache-control': 'public, max-age=3600' } });
}
