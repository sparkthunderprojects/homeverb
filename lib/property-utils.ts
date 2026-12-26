import { lookupOutcode, lookupPostcodeWithFallback } from '@/lib/postcodes';
export type PriceFields = {
  price: number | null;
  display_price: string | null;
  listing_type: string;
  price_qualifier?: string | null;
  property_type?: string | null;
};

export function formatMoney(n: number) {
  return `£${n.toLocaleString('en-GB')}`;
}

export function formatPrice(p: PriceFields) {
  if (p.display_price) return p.display_price;
  // commercial lettings are quoted per year, homes per month
  if (p.price) return formatMoney(p.price) + (p.listing_type === 'rent' ? (p.property_type === 'commercial' ? ' per year' : ' pcm') : '');
  return 'Price on application';
}

export function daysSince(iso?: string | null) {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

export function shortDate(iso?: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Repayment mortgage payment per month. */
export function monthlyPayment(loan: number, annualRatePct: number, years: number) {
  const r = annualRatePct / 100 / 12;
  const n = years * 12;
  if (loan <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
}

/** Illustrative monthly cost: 10% deposit, 5% rate, 25 years. */
export function estimateMonthly(price: number | null) {
  if (!price) return null;
  return Math.round(monthlyPayment(price * 0.9, 5, 25));
}

/** England stamp duty (from 1 Apr 2025 bands). */
export function stampDuty(price: number, opts: { firstTime?: boolean; additional?: boolean } = {}) {
  const bands = opts.firstTime && price <= 500000
    ? [[300000, 0], [500000, 0.05]]
    : [[125000, 0], [250000, 0.02], [925000, 0.05], [1500000, 0.1], [Infinity, 0.12]];
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of bands) {
    if (price > lower) tax += (Math.min(price, upper) - lower) * rate;
    lower = upper;
  }
  if (opts.additional) tax += price * 0.05;
  return Math.round(tax);
}

export function haversineMiles(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** Geocode a UK postcode / outcode / place name via postcodes.io. */
export async function geocodeUK(q: string): Promise<{ lat: number; lng: number } | null> {
  const term = q.trim();
  if (!term) return null;
  try {
    const isPostcode = /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*(\d[A-Za-z]{2})?$/.test(term);
    if (isPostcode) {
      const compact = term.replace(/\s+/g, '');
      const full = compact.length > 4;
      if (full) {
        const hit = await lookupPostcodeWithFallback(compact);
        if (hit) return { lat: hit.lat, lng: hit.lng };
      } else {
        const hit = await lookupOutcode(compact);
        if (hit) return { lat: hit.lat, lng: hit.lng };
        const r = await fetch(`https://api.postcodes.io/outcodes/${encodeURIComponent(compact)}`);
        if (r.ok) {
          const j: any = await r.json();
          if (j.result?.latitude) return { lat: j.result.latitude, lng: j.result.longitude };
        }
      }
    }
    const r = await fetch(`https://api.postcodes.io/places?q=${encodeURIComponent(term)}&limit=8`);
    if (r.ok) {
      const j: any = await r.json();
      // Prefer a city or town over a hamlet of the same name (e.g. Slough, Berkshire over Slough, Powys)
      const rank: Record<string, number> = { City: 0, Town: 1, 'Suburban Area': 2, Village: 3 };
      const results: any[] = (j.result || []).filter((x: any) => x?.latitude);
      const exact = results.filter((x) => String(x.name_1 || '').toLowerCase() === term.toLowerCase());
      const pool = exact.length ? exact : results;
      const hit = [...pool].sort((a, b) => (rank[a.local_type] ?? 9) - (rank[b.local_type] ?? 9))[0];
      if (hit?.latitude) return { lat: hit.latitude, lng: hit.longitude };
    }
  } catch {}
  return null;
}

/** A drawn search area travels in the URL as "lat,lng;lat,lng;..." (4 decimal places, 3 to 60 corners, inside the UK). */
export type Poly = [number, number][];

export function parsePoly(raw: string): Poly | null {
  if (!raw) return null;
  const pts: Poly = [];
  for (const part of raw.split(';').slice(0, 60)) {
    const [a, b] = part.split(',').map(Number);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a < 49 || a > 61 || b < -9 || b > 2.5) return null;
    pts.push([a, b]);
  }
  return pts.length >= 3 ? pts : null;
}

export function formatPoly(poly: Poly): string {
  return poly.map(([a, b]) => `${a.toFixed(4)},${b.toFixed(4)}`).join(';');
}

export function pointInPoly(lat: number, lng: number, poly: Poly): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lng !== yj > lng && lat < ((xj - xi) * (lng - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function polyBounds(poly: Poly) {
  const lats = poly.map((p) => p[0]);
  const lngs = poly.map((p) => p[1]);
  return { minLat: Math.min(...lats), maxLat: Math.max(...lats), minLng: Math.min(...lngs), maxLng: Math.max(...lngs) };
}
