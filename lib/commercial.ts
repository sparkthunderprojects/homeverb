export const COMMERCIAL_USES = [
  { value: 'office', label: 'Office' },
  { value: 'retail', label: 'Retail' },
  { value: 'industrial', label: 'Industrial and warehouse' },
  { value: 'leisure', label: 'Leisure and hospitality' },
  { value: 'medical', label: 'Medical and education' },
  { value: 'land', label: 'Land and development' },
  { value: 'mixed', label: 'Mixed use' },
  { value: 'other', label: 'Other' },
] as const;

export const COMMERCIAL_SERVICES = [
  { value: 'sales', label: 'Sales' },
  { value: 'lettings', label: 'Lettings' },
  { value: 'rent_reviews', label: 'Rent reviews and lease renewals' },
  { value: 'valuations', label: 'Valuations' },
  { value: 'investment', label: 'Investment' },
  { value: 'auctions', label: 'Auctions' },
] as const;

export const SQFT_PER_SQM = 10.7639;

export const useLabel = (v: string | null | undefined) => COMMERCIAL_USES.find((u) => u.value === v)?.label ?? 'Commercial';
export const serviceLabel = (v: string) => COMMERCIAL_SERVICES.find((u) => u.value === v)?.label ?? v;

type P = {
  price?: number | null;
  display_price?: string | null;
  listing_type?: string | null;
  floor_area_sqft?: number | null;
  floor_area_sqm?: number | null;
  income_pa?: number | null;
  price_qualifier?: string | null;
};

const money = (n: number) => `£${n.toLocaleString('en-GB')}`;

export function sqftOf(p: P): number | null {
  if (p.floor_area_sqft) return p.floor_area_sqft;
  if (p.floor_area_sqm) return Math.round(p.floor_area_sqm * SQFT_PER_SQM);
  return null;
}

/** For lettings the stored price is the rent per year. */
export function perSqft(p: P): number | null {
  const a = sqftOf(p);
  if (!a || !p.price) return null;
  return p.listing_type === 'rent' ? Number((p.price / a).toFixed(2)) : Math.round(p.price / a);
}

export const fmtPsf = (n: number) => `£${Number.isInteger(n) ? n : n.toFixed(2)}`;

/** What the card and the listing page lead with. Lettings lead with the rate per sq ft when we know the size. */
export function commercialHeadline(p: P): { main: string; sub: string } {
  const rent = p.listing_type === 'rent';
  const a = sqftOf(p);
  const size = a ? `${a.toLocaleString('en-GB')} sq ft` : '';
  const psf = perSqft(p);
  if (!p.price) return { main: rent ? 'Rent on application' : 'Price on application', sub: size };
  if (rent) {
    const yr = `${money(p.price)} per year`;
    return psf ? { main: `${fmtPsf(psf)} per sq ft`, sub: [yr, size].filter(Boolean).join(' · ') } : { main: yr, sub: size };
  }
  const bits = [psf ? `${fmtPsf(psf)} per sq ft` : '', p.income_pa ? `Income ${money(p.income_pa)} a year` : ''].filter(Boolean);
  return { main: p.display_price || money(p.price), sub: bits.join(' · ') };
}

export function grossYield(price?: number | null, income?: number | null): number | null {
  if (!price || !income) return null;
  return Number(((income / price) * 100).toFixed(1));
}

export const commercialImages = (imgs?: { url: string; position: number }[] | null) =>
  (imgs || []).slice().sort((a, b) => a.position - b.position);
