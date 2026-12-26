import rents from '../public/rents/index.json';
import { lookupPostcode } from '@/lib/postcodes';

/** One local authority from the ONS Price Index of Private Rents (see scripts/build-rent-data.py). */
type Rec = { n: string; m: string; a: number | null; b: (number | null)[]; t: (number | null)[] };
const DATA = rents as unknown as Record<string, Rec>;

const BED_LABEL = ['1 bed', '2 bed', '3 bed', '4+ bed'];
const TYPE_LABEL = ['detached', 'semi-detached', 'terraced', 'flat or maisonette'];

export type RentBasis = { label: string; monthly: number };
export type RentEstimate = {
  area: string;
  month: string; // YYYY-MM
  bases: RentBasis[]; // one or two figures, lowest first
  basis: 'specific' | 'area';
};

/** Index into the ONS property-type columns, or null when the type is not one of the four ONS publishes. */
export function typeIndex(t: string | null | undefined): number | null {
  const s = (t || '').toLowerCase();
  if (s.includes('semi')) return 1;
  if (s.includes('detached')) return 0;
  if (s.includes('terrac') || s.includes('town') || s.includes('mews')) return 2;
  if (s.includes('flat') || s.includes('apartment') || s.includes('maisonette') || s.includes('studio')) return 3;
  return null;
}

type Where = { postcode?: string | null; latitude?: number | null; longitude?: number | null };

async function getJson(url: string) {
  try {
    const r = await fetch(url, { next: { revalidate: 86400 * 14 }, signal: AbortSignal.timeout(5000) });
    return await r.json();
  } catch {
    return null;
  }
}

/** The local authority code for a listing: its postcode first, then its map position (a postcode can have been retired). */
export async function authorityCode(p: Where): Promise<string | null> {
  const compact = (p.postcode || '').replace(/\s+/g, '').toUpperCase();
  let lat = p.latitude ?? null;
  let lng = p.longitude ?? null;
  if (compact.length >= 5) {
    const local = await lookupPostcode(compact);
    if (local?.laCode) return local.laCode;
    const pj = await getJson(`https://api.postcodes.io/postcodes/${encodeURIComponent(compact)}`);
    const code = pj?.result?.codes?.admin_district;
    if (code) return code;
    if (lat == null || lng == null) {
      lat = pj?.terminated?.latitude ?? null;
      lng = pj?.terminated?.longitude ?? null;
    }
  }
  if (lat != null && lng != null) {
    const rj = await getJson(`https://api.postcodes.io/postcodes?lon=${lng}&lat=${lat}&limit=1`);
    return rj?.result?.[0]?.codes?.admin_district ?? null;
  }
  return null;
}

/** Average private rent for this kind of home in its local authority. England and Wales only. */
export async function loadRentEstimate(p: Where & { bedrooms?: number | null; property_type?: string | null }): Promise<RentEstimate | null> {
  const code = await authorityCode(p);
  const rec = code ? DATA[code] : null;
  if (!rec) return null;
  const bases: RentBasis[] = [];
  const beds = p.bedrooms ?? 0;
  if (beds >= 1) {
    const i = Math.min(beds, 4) - 1;
    const v = rec.b[i];
    if (v) bases.push({ label: `${BED_LABEL[i]} homes`, monthly: v });
  }
  const ti = typeIndex(p.property_type);
  if (ti != null) {
    const v = rec.t[ti];
    if (v) bases.push({ label: `${TYPE_LABEL[ti]} homes`, monthly: v });
  }
  if (bases.length) {
    bases.sort((a, b) => a.monthly - b.monthly);
    return { area: rec.n, month: rec.m, bases, basis: 'specific' };
  }
  return rec.a ? { area: rec.n, month: rec.m, bases: [{ label: 'homes of all sizes', monthly: rec.a }], basis: 'area' } : null;
}
