export const runtime = 'edge';
import type { Metadata } from 'next';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { AgentSearchExperience } from '@/components/agents/agent-search-experience';
import { AgentsLanding } from '@/components/agents/agents-landing';
import { AGENCY_COLS, agencySearchFilter, safeTerm, type Agency } from '@/lib/agency-utils';
import { geocodeUK, haversineMiles } from '@/lib/property-utils';

export const metadata: Metadata = {
  title: 'Find an estate agent | Homeverb',
  description: 'Search UK estate agents by name, town or postcode, on a map or as a list. Agents can claim their branch and list properties on Homeverb.',
};

const LIMIT = 1000;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export default async function EstateAgentsPage({ searchParams }: { searchParams: { [k: string]: string | string[] | undefined } }) {
  const q = safeTerm(one(searchParams.q));
  const city = safeTerm(one(searchParams.city));
  const radius = Number(one(searchParams.radius)) || 0;
  const sortParam = one(searchParams.sort);
  const claimedOnly = one(searchParams.claimed) === '1';
  const withListings = one(searchParams.listings) === '1';

  const supabase = createPublicClient();

  const resultKeys = ['q', 'city', 'radius', 'claimed', 'listings', 'sort', 'all', 'view'];
  const isLanding = !resultKeys.some((k) => one(searchParams[k]));
  if (isLanding) {
    const [{ count }, { data: cityRows }] = await Promise.all([
      supabase.from('agency_directory_public').select('id', { count: 'exact', head: true }),
      supabase.from('agency_directory_public').select('city').not('city', 'is', null).limit(2000),
    ]);
    const t = new Map<string, number>();
    (cityRows || []).forEach((r: any) => t.set(r.city, (t.get(r.city) || 0) + 1));
    return (
      <div className="min-h-screen bg-slate-50">
        <PublicNav />
        <AgentsLanding total={count ?? 0} cities={Array.from(t.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8)} />
        <PublicFooter />
      </div>
    );
  }
  const initialView = one(searchParams.view);

  const center = radius && q ? await geocodeUK(q) : null;

  let query = supabase.from('agency_directory_public').select(AGENCY_COLS, { count: 'exact' });
  if (center) {
    const dLat = radius / 69;
    const dLng = radius / (69 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)));
    query = query.gte('latitude', center.lat - dLat).lte('latitude', center.lat + dLat).gte('longitude', center.lng - dLng).lte('longitude', center.lng + dLng);
  } else {
    const f = agencySearchFilter(q);
    if (f) query = query.or(f);
  }
  if (city) query = query.ilike('city', city);
  if (claimedOnly) query = query.eq('claimed', true);
  if (withListings) query = query.gt('listing_count', 0);

  if (sortParam === 'name') query = query.order('name');
  else if (sortParam === 'listings') query = query.order('listing_count', { ascending: false }).order('name');
  else query = query.order('claimed', { ascending: false }).order('name');

  const { data, count } = await query.range(0, LIMIT - 1);
  let agencies = (data || []) as unknown as Agency[];
  const logoIds = agencies.map((a) => a.agent_id).filter(Boolean) as string[];
  if (logoIds.length) {
    const { data: lg } = await supabase.from('agents').select('id, logo_url').in('id', logoIds.slice(0, 200));
    const byId = new Map((lg || []).map((x: any) => [x.id, x.logo_url as string | null]));
    agencies = agencies.map((a) => ({ ...a, logo_url: a.agent_id ? byId.get(a.agent_id) ?? null : null }));
  }
  let total = count ?? agencies.length;

  if (center) {
    agencies = agencies
      .filter((a) => a.latitude != null && a.longitude != null)
      .map((a) => ({ ...a, distance_miles: haversineMiles(center.lat, center.lng, Number(a.latitude), Number(a.longitude)) }))
      .filter((a) => (a.distance_miles as number) <= radius);
    if (sortParam !== 'name' && sortParam !== 'listings' && sortParam !== 'best') {
      agencies.sort((a, b) => (a.distance_miles as number) - (b.distance_miles as number));
    }
    total = agencies.length;
  }

  const { data: cityRows } = await supabase.from('agency_directory_public').select('city').not('city', 'is', null).limit(2000);
  const tally = new Map<string, number>();
  (cityRows || []).forEach((r: any) => tally.set(r.city, (tally.get(r.city) || 0) + 1));
  const topCities = Array.from(tally.entries()).sort((a, b) => b[1] - a[1]).slice(0, 16);

  const where = city || (q && !center ? q : '') || (center ? `${radius} ${radius === 1 ? 'mile' : 'miles'} of ${q}` : '');
  const heading = where ? `Estate agents ${center ? 'within' : 'in'} ${where}` : 'Find an estate agent';

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <AgentSearchExperience
        agencies={agencies}
        total={total}
        heading={heading}
        topCities={topCities}
        hasCenter={Boolean(center)}
        radiusMissed={Boolean(radius && q && !center)}
        initialView={initialView === 'map' || initialView === 'grid' || initialView === 'split' ? initialView : 'list'}
      />
      <PublicFooter />
    </div>
  );
}
