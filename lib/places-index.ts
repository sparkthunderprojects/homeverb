import { SITE_URL } from '@/lib/site';

/** Towns, cities and counties built from the sold-prices data (scripts/build-places-index.py -> public/geo/places.json). */
export type PlaceTown = { n: string; s: string; k: number; c: string; d: string; o: string[]; la: number; ln: number };
export type PlaceCounty = { n: string; s: string; k: number; la: number; ln: number; near: string[]; within: string[] };
export type PlacesIndex = { towns: PlaceTown[]; counties: PlaceCounty[] };

const base = () => (typeof window === 'undefined' ? SITE_URL : '');
let cache: Promise<PlacesIndex | null> | null = null;
export function loadPlaces(): Promise<PlacesIndex | null> {
  if (!cache) cache = fetch(`${base()}/geo/places.json`).then((r) => (r.ok ? (r.json() as Promise<PlacesIndex>) : null)).catch(() => null);
  return cache;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Counties whose names start with, or contain, what the person typed. Used by the location boxes. */
export async function countySuggestions(q: string): Promise<{ label: string; sub: string; value: string }[]> {
  const idx = await loadPlaces();
  const n = norm(q);
  if (!idx || n.length < 2) return [];
  const hits = idx.counties.filter((c) => norm(c.n).startsWith(n) || norm(c.n).split(' ').some((w) => w.startsWith(n)));
  return hits.sort((a, b) => b.k - a.k).slice(0, 2).map((c) => ({ label: c.n, sub: 'County or area', value: c.n }));
}

export type FooterLists = { kind: 'county' | 'town'; nearbyTitle: string; nearby: string[]; withinTitle: string; within: string[]; countyName?: string } | null;

type Village = { n: string; s: string; k: number; la: number; ln: number; t: string; c: string };
let vCache: Promise<Village[]> | null = null;
function loadVillages(): Promise<Village[]> {
  if (!vCache) vCache = fetch(`${base()}/geo/villages.json`).then((r) => (r.ok ? (r.json() as Promise<Village[]>) : [])).catch(() => []);
  return vCache;
}

const miles = (a: { la: number; ln: number }, b: { la: number; ln: number }) =>
  Math.hypot((a.la - b.la) * 69, (a.ln - b.ln) * 69 * Math.cos((a.la * Math.PI) / 180));

/** "Nearby" and "Within" for the search footer, from the place list. Null when the name is not a known town or county.
 *  Towns: villages (civil parishes from the ONS postcode file) within 8 miles, and other towns within 15 miles.
 *  Counties: the five nearest counties, and the main towns. */
export async function footerLists(location: string): Promise<FooterLists> {
  const idx = await loadPlaces();
  const n = norm(location);
  if (!idx || !n) return null;
  const byS = new Map(idx.towns.map((t) => [t.s, t]));
  const county = idx.counties.find((c) => norm(c.n) === n);
  const town = idx.towns.filter((t) => norm(t.n) === n).sort((a, b) => b.k - a.k)[0];
  // a name that is both (Bolton, Cardiff): the town wins, it is what people mean
  if (town) {
    const vills = await loadVillages();
    const villages = vills.filter((v) => norm(v.n) !== n && miles(v, town) <= 8).sort((a, b) => miles(a, town) - miles(b, town)).slice(0, 8).map((v) => v.n.split(/ with | cum | and /i)[0].trim());
    const towns = idx.towns.filter((t) => t.s !== town.s && miles(t, town) <= 15).sort((a, b) => miles(a, town) - miles(b, town)).slice(0, 8).map((t) => t.n);
    const cty = idx.counties.find((c) => c.s === town.c);
    return { kind: 'town', nearbyTitle: `Villages near ${location}`, nearby: villages, withinTitle: `Towns near ${location}`, within: towns, countyName: cty?.n };
  }
  if (county) {
    const counties = new Map(idx.counties.map((c) => [c.s, c]));
    return {
      kind: 'county',
      nearbyTitle: 'Nearby counties',
      nearby: county.near.map((s) => counties.get(s)?.n).filter(Boolean) as string[],
      withinTitle: `Main towns in ${location}`,
      within: county.within.map((s) => byS.get(s)?.n).filter(Boolean) as string[],
    };
  }
  return null;
}
