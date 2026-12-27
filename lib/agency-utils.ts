export type Agency = {
  id: string;
  logo_url?: string | null;
  slug: string;
  name: string;
  category: string | null;
  website: string | null;
  phone: string | null;
  facebook_url: string | null;
  linkedin_url: string | null;
  street: string | null;
  city: string | null;
  region: string | null;
  postcode: string | null;
  latitude: number | null;
  longitude: number | null;
  claimed: boolean;
  agent_id: string | null;
  listing_count: number;
  distance_miles?: number | null;
};

export const AGENCY_COLS =
  'id,slug,name,category,website,phone,facebook_url,linkedin_url,street,city,region,postcode,latitude,longitude,claimed,agent_id,listing_count';

export function hostOf(url?: string | null) {
  if (!url) return '';
  return url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '');
}

export function agencyAddress(a: Pick<Agency, 'street' | 'city' | 'postcode'>) {
  return [a.street, a.city, a.postcode].filter(Boolean).join(', ');
}

/** Escape a user term for use inside a PostgREST ilike filter. */
export function safeTerm(q: string) {
  return q.replace(/[%,()*\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}

export function agencySearchFilter(q: string) {
  const t = safeTerm(q);
  if (!t) return null;
  const compact = t.replace(/\s+/g, '');
  const parts = [`name.ilike.%${t}%`, `city.ilike.%${t}%`, `street.ilike.%${t}%`, `postcode.ilike.%${t}%`];
  if (compact !== t) parts.push(`postcode.ilike.%${compact}%`);
  return parts.join(',');
}
