import { createPublicClient } from '@/lib/supabase/public';
import { lookupManyWithFallback, lookupPostcodeWithFallback, splitPostcode } from '@/lib/postcodes';
import { haversineMiles } from '@/lib/property-utils';

export type NearFirm = { id: string; name: string; href: string; place: string | null; miles: number; phone: string | null; website: string | null; ref: string | null };
export type NextSteps = { out: string; conveyancers: NearFirm[]; brokers: NearFirm[] };

const compact = (x: string | null | undefined) => (x || '').toUpperCase().replace(/\s+/g, '');
const MAX_MILES = 15;

/** Firms near a home. Candidates are picked by postcode text (the home's district, then the wider area if too few) and then
 *  placed with the ONS postcode data, so there are no extra tables or stored coordinates. Nothing is ranked: the list is ordered by distance only. */
export async function loadNextSteps(postcode: string | null, lat: number | null, lng: number | null, per = 3): Promise<NextSteps | null> {
  const s = splitPostcode(postcode || '');
  if (!s) return null;
  let here = lat != null && lng != null ? { lat: Number(lat), lng: Number(lng) } : null;
  if (!here) { const p = await lookupPostcodeWithFallback(`${s.out}${s.inn}`); if (p) here = { lat: p.lat, lng: p.lng }; }
  if (!here) return null;
  const sb = createPublicClient();
  const district = `${s.out} %`;
  const wider = `${s.out.replace(/^([A-Z]{1,2}\d).*$/, '$1')}%`;

  const fetchConv = async (pat: string, limit: number) => ((await sb.from('conveyancers_public').select('id, name, slug, town, postcode, phone, website, regulator, regulator_number').ilike('postcode', pat).limit(limit)).data || []) as any[];
  const fetchBro = async (pat: string, limit: number) => ((await sb.from('brokers').select('id, name, slug, city, postcode, phone, website').eq('status', 'approved').in('listing_status', ['active', 'comped', 'past_due']).ilike('postcode', pat).limit(limit)).data || []) as any[];

  let [c, b] = await Promise.all([fetchConv(district, 80), fetchBro(district, 80)]);
  const [c2, b2] = await Promise.all([c.length < 8 ? fetchConv(wider, 160) : Promise.resolve(c), b.length < 8 ? fetchBro(wider, 160) : Promise.resolve(b)]);
  c = c2; b = b2;

  const geo = await lookupManyWithFallback([...c, ...b].map((x) => x.postcode).filter(Boolean));
  const place = (list: any[], hrefBase: string, town: (x: any) => string | null, ref: (x: any) => string | null): NearFirm[] =>
    list.map((x) => {
      const g = geo.get(compact(x.postcode));
      if (!g) return null;
      return { id: x.id, name: x.name, href: `${hrefBase}/${x.slug}`, place: town(x), miles: haversineMiles(here!.lat, here!.lng, g.lat, g.lng), phone: x.phone || null, website: x.website || null, ref: ref(x) } as NearFirm;
    }).filter((x): x is NearFirm => !!x && x.miles <= MAX_MILES).sort((a, z) => a.miles - z.miles || a.name.localeCompare(z.name)).slice(0, per);

  const conveyancers = place(c, '/conveyancers', (x) => x.town, (x) => (x.regulator_number ? `${x.regulator || 'Regulator'} number ${x.regulator_number}` : null));
  const brokers = place(b, '/brokers', (x) => x.city, () => null);
  return { out: s.out, conveyancers, brokers };
}
