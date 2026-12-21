// Sold-price data (HM Land Registry Price Paid Data) lives as small JSON files in Cloudflare R2,
// split by postcode sector / outcode / town. Server-side only.
import { PROPERTY_TYPES, sectorOf } from '@/lib/sold-utils';

export const SOLD_DATA_URL = process.env.NEXT_PUBLIC_SOLD_DATA_URL || 'https://pub-b356dc9eaac14e7bad01d83078aa6b76.r2.dev';

export type Sale = {
  price: number; date: string; pc: string; type: string; isNew: boolean; tenure: string;
  paon: string; saon: string; street: string; locality: string; town: string; prevPrice: number | null;
};
type RawSale = [number, string, string, string, string, string, string, string, string, string, string];

export type OutcodeMeta = {
  o: string; n: number; sectors: Record<string, number>; stats: Record<string, [number, number, number]>;
  streets: Record<string, string>; towns: [string, number][]; recent: RawSale[];
};
export type TownFile = { name: string; outcodes: [string, number][] };

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${SOLD_DATA_URL}/${path}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(4000) } as RequestInit);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const getOutcode = (o: string) => getJson<OutcodeMeta>(`o/${o}.json`);
export const getSectorRaw = (o: string, d: string) => getJson<RawSale[]>(`s/${o}-${d}.json`);
export const getTown = (slug: string) => getJson<TownFile>(`t/${slug}.json`);
export const getTownsIndex = () => getJson<[string, string, number][]>('meta/towns.json');
export const getOutcodeSummary = () => getJson<Record<string, [number, number, string]>>('meta/outcodes.json');

export function toSales(raw: RawSale[]): Sale[] {
  // raw is newest first. Work out each sale's previous sale price at the same address.
  const last = new Map<string, number>();
  const out: Sale[] = new Array(raw.length);
  for (let i = raw.length - 1; i >= 0; i--) {
    const r = raw[i];
    const key = `${r[7]}|${r[6]}|${r[8]}|${r[2]}`;
    out[i] = { price: r[0], date: r[1], pc: r[2], type: r[3], isNew: r[4] === 'Y', tenure: r[5], paon: r[6], saon: r[7], street: r[8], locality: r[9], town: r[10], prevPrice: last.get(key) ?? null };
    last.set(key, r[0]);
  }
  return out;
}

export type Query =
  | { kind: 'postcode'; outcode: string; sector: string; pc: string }
  | { kind: 'sector'; outcode: string; sector: string }
  | { kind: 'outcode'; outcode: string }
  | { kind: 'street'; outcode: string; street: string }
  | { kind: 'text'; text: string };

const OUT = '[A-Z]{1,2}[0-9][A-Z0-9]?';
export function parseQuery(raw: string): Query {
  const q = raw.toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  let m = q.match(new RegExp(`^(${OUT}) ?([0-9])([A-Z]{2})$`));
  if (m) return { kind: 'postcode', outcode: m[1], sector: m[2], pc: `${m[1]} ${m[2]}${m[3]}` };
  m = q.match(new RegExp(`^(${OUT}) ([0-9])$`));
  if (m) return { kind: 'sector', outcode: m[1], sector: m[2] };
  m = q.match(new RegExp(`^(${OUT})$`));
  if (m) return { kind: 'outcode', outcode: m[1] };
  m = q.match(new RegExp(`^(.+) (${OUT})$`));
  if (m && /[0-9]/.test(m[2]) && /[A-Z]/.test(m[1])) return { kind: 'street', outcode: m[2], street: m[1] };
  return { kind: 'text', text: q };
}

export type Filters = { types: string[]; min: number | null; max: number | null; from: number | null; to: number | null; tenure: string; isNew: string; sort: string };

export function applyFilters(sales: Sale[], f: Filters): Sale[] {
  const out = sales.filter((s) => {
    if (f.types.length && !f.types.includes(s.type)) return false;
    if (f.min && s.price < f.min) return false;
    if (f.max && s.price > f.max) return false;
    const y = Number(s.date.slice(0, 4));
    if (f.from && y < f.from) return false;
    if (f.to && y > f.to) return false;
    if (f.tenure === 'freehold' && s.tenure !== 'F') return false;
    if (f.tenure === 'leasehold' && s.tenure !== 'L') return false;
    if (f.isNew === '1' && !s.isNew) return false;
    if (f.isNew === '0' && s.isNew) return false;
    return true;
  });
  const by: Record<string, (a: Sale, b: Sale) => number> = {
    date_desc: (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0),
    date_asc: (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0),
    price_desc: (a, b) => b.price - a.price,
    price_asc: (a, b) => a.price - b.price,
  };
  return out.sort(by[f.sort] || by.date_desc);
}

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b); const n = s.length;
  return n === 0 ? null : n % 2 ? s[(n - 1) / 2] : Math.round((s[n / 2 - 1] + s[n / 2]) / 2);
};

export type Summary = {
  count: number; median: number | null; average: number | null; min: number | null; max: number | null; latest: string | null;
  by_type: { type: string; count: number; median: number }[]; by_year: { year: number; count: number; median: number }[];
};
export function summarise(sales: Sale[]): Summary {
  const prices = sales.map((s) => s.price);
  const types = new Map<string, number[]>(); const years = new Map<number, number[]>();
  let latest: string | null = null;
  for (const s of sales) {
    (types.get(s.type) || types.set(s.type, []).get(s.type)!).push(s.price);
    const y = Number(s.date.slice(0, 4));
    (years.get(y) || years.set(y, []).get(y)!).push(s.price);
    if (!latest || s.date > latest) latest = s.date;
  }
  return {
    count: sales.length, median: median(prices), average: prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : null,
    min: prices.length ? Math.min(...prices) : null, max: prices.length ? Math.max(...prices) : null, latest,
    by_type: Array.from(types.entries()).filter(([t]) => t in PROPERTY_TYPES).map(([type, v]) => ({ type, count: v.length, median: median(v)! })).sort((a, b) => b.count - a.count),
    by_year: Array.from(years.entries()).sort((a, b) => a[0] - b[0]).map(([year, v]) => ({ year, count: v.length, median: median(v)! })),
  };
}

export const pcSlug = (pc: string) => pc.replace(/\s+/g, '').toUpperCase();
export function pcFromSlug(slug: string): string | null {
  const m = slug.toUpperCase().match(new RegExp(`^(${OUT})([0-9][A-Z]{2})$`));
  return m ? `${m[1]} ${m[2]}` : null;
}
export { sectorOf };
