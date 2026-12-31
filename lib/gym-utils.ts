export type Gym = {
  id: string;
  slug: string;
  name: string;
  category: string | null;
  website: string | null;
  phone: string | null;
  street: string | null;
  city: string | null;
  region: string | null;
  postcode: string | null;
  latitude: number | null;
  longitude: number | null;
  distance_miles?: number | null;
};

export const GYM_COLS = 'id,slug,name,category,website,phone,street,city,region,postcode,latitude,longitude';

export const GYM_CREDIT = 'Gym details from The Gym Directory, built on Sport England Active Places data (CC BY 4.0, modified). England only. Check opening times and whether a gym is open to non-members with the gym.';

export function gymAddress(g: Pick<Gym, 'street' | 'city' | 'postcode'>) {
  return [g.street, g.city, g.postcode].filter(Boolean).join(', ');
}

export function gymHost(url?: string | null) {
  if (!url) return '';
  return url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '');
}

/** Only http(s) links are shown. */
export function safeUrl(url?: string | null) {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

export function gymSearchFilter(term: string) {
  const t = term.replace(/[%,()*\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!t) return null;
  const compact = t.replace(/\s+/g, '');
  const parts = [`name.ilike.%${t}%`, `city.ilike.%${t}%`, `street.ilike.%${t}%`, `postcode.ilike.%${t}%`];
  if (compact !== t) parts.push(`postcode.ilike.%${compact}%`);
  return parts.join(',');
}
