// Journey-time search helpers. Our server asks OpenRouteService so visitors stay on Homeverb.
// Answers are cached for a week to stay inside the free allowance.
import { geocodeUK } from '@/lib/property-utils';

export type JourneyMode = 'drive' | 'cycle' | 'walk';
export const JOURNEY_PROFILES: Record<JourneyMode, string> = { drive: 'driving-car', cycle: 'cycling-regular', walk: 'foot-walking' };
export const JOURNEY_WORDS: Record<JourneyMode, { by: string; verb: string }> = {
  drive: { by: 'by car', verb: 'drive' },
  cycle: { by: 'by bike', verb: 'cycle' },
  walk: { by: 'on foot', verb: 'walk' },
};

const inUK = (lat: number, lng: number) => lat > 49.5 && lat < 61 && lng > -9 && lng < 2.5;
const r4 = (n: number) => Math.round(n * 1e4) / 1e4;

function orsKey(): string {
  let env: any;
  try { env = (globalThis as any)[Symbol.for('__cloudflare-request-context__')]?.env; } catch { env = null; }
  return (env && env.ORS_API_KEY) || process.env.ORS_API_KEY || '';
}

async function cached<T>(url: string, make: () => Promise<T | null>): Promise<T | null> {
  const cache: Cache | undefined = (globalThis as any).caches?.default;
  const key = new Request(url);
  try { const hit = await cache?.match(key); if (hit) return (await hit.json()) as T; } catch { /* ignore */ }
  const v = await make();
  if (v && cache) {
    try { await cache.put(key, new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=604800' } })); } catch { /* ignore */ }
  }
  return v;
}

/** Cut a long outline down to at most `max` points, keeping its shape (even spacing along the outline). */
function thin(pts: [number, number][], max: number): [number, number][] {
  if (pts.length <= max) return pts;
  const out: [number, number][] = [];
  for (let i = 0; i < max; i++) out.push(pts[Math.floor((i * pts.length) / max)]);
  return out;
}

export type JourneyArea = { centre: { lat: number; lng: number }; polygon: [number, number][] };

/** Where is the place, and which area can be reached from it in `mins` minutes? null = no key or no answer. */
export async function journeyArea(place: string, mode: JourneyMode, mins: number): Promise<{ off: true } | { error: 'place' | 'busy' } | JourneyArea> {
  const key = orsKey();
  if (!key) return { off: true };
  const g = await geocodeUK(place);
  if (!g || !inUK(g.lat, g.lng)) return { error: 'place' };
  const profile = JOURNEY_PROFILES[mode];
  const url = `https://homeverb.co.uk/__iso/${profile}/${r4(g.lat)},${r4(g.lng)}/${mins}`;
  const poly = await cached<[number, number][]>(url, async () => {
    try {
      const res = await fetch(`https://api.openrouteservice.org/v2/isochrones/${profile}`, {
        method: 'POST',
        headers: { Authorization: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ locations: [[g.lng, g.lat]], range: [mins * 60], range_type: 'time', smoothing: 25 }),
      });
      if (!res.ok) return null;
      const j: any = await res.json();
      const ring: number[][] | undefined = j?.features?.[0]?.geometry?.coordinates?.[0];
      if (!ring || ring.length < 4) return null;
      const pts = ring.slice(0, -1).map((c) => [r4(c[1]), r4(c[0])] as [number, number]);
      return thin(pts, 58);
    } catch { return null; }
  });
  if (!poly) return { error: 'busy' };
  return { centre: g, polygon: poly };
}

/** Minutes from the place to each home (null where there is no road route). One call for the whole list. */
export async function journeyTimes(origin: { lat: number; lng: number }, mode: JourneyMode, homes: { id: string; lat: number; lng: number }[]): Promise<Record<string, number>> {
  const key = orsKey();
  const list = homes.slice(0, 80);
  if (!key || !list.length) return {};
  const profile = JOURNEY_PROFILES[mode];
  const ids = list.map((h) => `${h.id}:${r4(h.lat)},${r4(h.lng)}`).join('|');
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(ids)))).map((b) => b.toString(16).padStart(2, '0')).join('');
  const url = `https://homeverb.co.uk/__mtx/${profile}/${r4(origin.lat)},${r4(origin.lng)}/${digest}`;
  const out = await cached<Record<string, number>>(url, async () => {
    try {
      const res = await fetch(`https://api.openrouteservice.org/v2/matrix/${profile}`, {
        method: 'POST',
        headers: { Authorization: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locations: [[origin.lng, origin.lat], ...list.map((h) => [h.lng, h.lat])],
          sources: [0],
          destinations: list.map((_, i) => i + 1),
          metrics: ['duration'],
        }),
      });
      if (!res.ok) return null;
      const j: any = await res.json();
      const row: (number | null)[] | undefined = j?.durations?.[0];
      if (!row) return null;
      const m: Record<string, number> = {};
      list.forEach((h, i) => { const s = row[i]; if (s != null && Number.isFinite(s)) m[h.id] = Math.max(1, Math.round(s / 60)); });
      return m;
    } catch { return null; }
  });
  return out || {};
}
