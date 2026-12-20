export const PROPERTY_TYPES: Record<string, string> = {
  D: 'Detached',
  S: 'Semi-detached',
  T: 'Terraced',
  F: 'Flat / maisonette',
  O: 'Other',
};

export type SoldRow = {
  transaction_id: string;
  address_id: string;
  price: number;
  sold_on: string;
  property_type: string | null;
  new_build: boolean;
  tenure: string | null;
  paon: string | null;
  saon: string | null;
  street: string | null;
  locality: string | null;
  town: string | null;
  district: string | null;
  postcode: string | null;
  total: number;
};

export type AreaSummary = {
  count: number;
  median: number | null;
  average: number | null;
  min: number | null;
  max: number | null;
  latest: string | null;
  by_type: { type: string | null; count: number; median: number }[];
  by_year: { year: number; count: number; median: number }[];
};

export const gbp = (n: number | null | undefined) => (n == null ? '—' : `£${Math.round(n).toLocaleString('en-GB')}`);

export function gbpShort(n: number) {
  if (n >= 1_000_000) return `£${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 2)}m`;
  if (n >= 1000) return `£${Math.round(n / 1000)}k`;
  return `£${n}`;
}

export function titleCase(s: string | null | undefined) {
  if (!s) return '';
  return s.toLowerCase().replace(/(^|[\s\-'(])([a-z])/g, (_, a, b) => a + b.toUpperCase());
}

export function niceDate(d: string | null | undefined) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00Z');
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function soldAddress(a: { saon?: string | null; paon?: string | null; street?: string | null; locality?: string | null; town?: string | null }) {
  const house = [a.paon, a.street].filter(Boolean).join(' ');
  return [a.saon, house, a.locality, a.town].filter(Boolean).map((p) => titleCase(p)).join(', ');
}

export function pctChange(now: number, prev: number | null) {
  if (!prev) return null;
  return ((now - prev) / prev) * 100;
}

/** "LS25 1AB" -> "LS25 1" (postcode sector), used for nearby sales */
export function sectorOf(postcode: string | null | undefined) {
  if (!postcode) return null;
  const [out, inn] = postcode.trim().toUpperCase().replace(/\s+/g, ' ').split(' ');
  return out && inn ? `${out} ${inn[0]}` : out || null;
}
