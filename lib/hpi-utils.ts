export type HpiRow = Record<string, number | string | null> & { month: string };

export const monthLabel = (d: string | null | undefined) => {
  if (!d) return '';
  return new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
};
export const monthShort = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

export function pct(n: number | null | undefined, digits = 1) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  const v = Number(n);
  return `${v > 0 ? '+' : ''}${v.toFixed(digits)}%`;
}
export const pctClass = (n: number | null | undefined) => (n == null ? 'text-slate-400' : Number(n) >= 0 ? 'text-emerald-700' : 'text-red-600');

/** last non-null value of a column in a (sorted ascending) series, plus its month */
export function lastValue(rows: HpiRow[], key: string): { value: number | null; month: string | null } {
  for (let i = rows.length - 1; i >= 0; i--) {
    const v = rows[i][key];
    if (v != null && v !== '') return { value: Number(v), month: rows[i].month as string };
  }
  return { value: null, month: null };
}

export const LEVEL_LABEL: Record<string, string> = {
  uk: 'United Kingdom',
  gb: 'Great Britain',
  england_wales: 'England and Wales',
  country: 'Country',
  region: 'Region',
  london_zone: 'London',
  county: 'County',
  local_authority: 'Local authority',
};

export const TYPE_ROWS: { key: string; label: string }[] = [
  { key: 'detached', label: 'Detached' },
  { key: 'semi_detached', label: 'Semi-detached' },
  { key: 'terraced', label: 'Terraced' },
  { key: 'flat', label: 'Flat / maisonette' },
];
export const BUYER_ROWS: { key: string; label: string; group: string }[] = [
  { key: 'cash', label: 'Cash buyers', group: 'Payment' },
  { key: 'mortgage', label: 'Mortgage buyers', group: 'Payment' },
  { key: 'ftb', label: 'First-time buyers', group: 'Buyer' },
  { key: 'foo', label: 'Existing owners moving', group: 'Buyer' },
  { key: 'new', label: 'New build', group: 'Property' },
  { key: 'old', label: 'Existing homes', group: 'Property' },
];

export const HPI_ATTRIBUTION = 'Contains HM Land Registry data © Crown copyright and database right 2026. Licensed under the Open Government Licence v3.0. UK House Price Index, produced by HM Land Registry with the Office for National Statistics, Registers of Scotland and Land and Property Services Northern Ireland.';
