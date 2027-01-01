import type { MetadataRoute } from 'next';
import { createPublicClient } from '@/lib/supabase/public';
import { getOutcodeSummary } from '@/lib/sold-store';
import { HELP_ARTICLES } from '@/lib/help/articles';
import { streetsDue } from '@/lib/street-sitemap';

import { SITE_URL } from '@/lib/site';
export const runtime = 'edge';
const BASE = SITE_URL;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const paths: { p: string; pri: number }[] = [
    ['/', 1], ['/360', 0.6], ['/360/agents', 0.6], ['/360/lettings', 0.6], ['/360/commercial', 0.6], ['/360/housebuilders', 0.5], ['/360/brokers', 0.6], ['/360/tradespeople', 0.5], ['/student', 0.8], ['/commercial', 0.8], ['/commercial/properties', 0.7], ['/commercial/agents', 0.7], ['/privacy', 0.3], ['/terms', 0.3], ['/cookies', 0.3], ['/terms/professionals', 0.3], ['/terms/schools', 0.3], ['/360', 0.6], ['/360/agents', 0.6], ['/360/brokers', 0.6], ['/for-brokers', 0.6], ['/for-schools', 0.4], ['/complaints', 0.3], ['/data-sources', 0.3], ['/accessibility', 0.3], ['/legal', 0.3], ['/properties', 0.9], ['/guides', 0.8], ['/place', 0.7], ['/estate-agents', 0.8], ['/gyms', 0.6], ['/mortgage-brokers', 0.7], ['/conveyancers', 0.7], ['/house-prices', 0.8], ['/sold-prices', 0.8], ['/home-value', 0.7], ['/valuation', 0.7], ['/feed-guide', 0.5],
    ['/our-sites', 0.4], ['/press', 0.3], ['/affordability', 0.6], ['/mortgage-calculator', 0.6], ['/stamp-duty-calculator', 0.6], ['/match', 0.5], ['/shortlist', 0.4], ['/viewing-planner', 0.4], ['/about', 0.4], ['/how-homeverb-works', 0.4], ['/rent-vs-buy', 0.5], ['/buy-to-let', 0.5], ['/buying-checklist', 0.5], ['/compare-areas', 0.5], ['/privacy', 0.2], ['/terms', 0.2], ['/cookies', 0.2],
  ].map(([p, pri]) => ({ p: p as string, pri: pri as number }));

  const sb = createPublicClient();
  const streets = await streetsDue(now);
  const [areas, props, agents, out, people, brokerFirms, brokerPeople, guides, places] = await Promise.all([
    sb.from('hpi_areas').select('slug').limit(2000),
    sb.from('properties').select('id,updated_at,market').neq('status', 'withdrawn').order('created_at', { ascending: false }).limit(5000),
    sb.from('agency_directory_public').select('slug').limit(5000),
    getOutcodeSummary(),
    sb.from('agent_profiles').select('slug,updated_at').eq('is_public', true).limit(5000),
    sb.from('brokers').select('slug,updated_at').eq('status', 'approved').in('listing_status', ['active', 'comped', 'past_due']).limit(2000),
    sb.from('broker_advisers').select('slug,updated_at, brokers:broker_id (status, listing_status)').eq('is_public', true).limit(5000),
    sb.from('articles').select('slug,updated_at').eq('status', 'published').limit(2000),
    sb.from('place_profiles').select('slug,updated_at').eq('status', 'approved').limit(5000),
  ]);

  return [
    ...paths.map(({ p, pri }) => ({ url: `${BASE}${p}`, lastModified: now, priority: pri })),
    ...(areas.data || []).map((a: any) => ({ url: `${BASE}/house-prices/${a.slug}`, lastModified: now, priority: 0.6 })),
    ...(props.data || []).map((p: any) => ({ url: `${BASE}${p.market === 'commercial' ? '/commercial/properties' : '/properties'}/${p.id}`, lastModified: p.updated_at ? new Date(p.updated_at) : now, priority: 0.7 })),
    ...(agents.data || []).map((a: any) => ({ url: `${BASE}/estate-agents/${a.slug}`, lastModified: now, priority: 0.5 })),
    ...(brokerFirms.data || []).map((a: any) => ({ url: `${BASE}/brokers/${a.slug}`, lastModified: a.updated_at ? new Date(a.updated_at) : now, priority: 0.6 })),
    ...(brokerPeople.data || []).filter((a: any) => a.brokers?.status === 'approved' && ['active', 'comped', 'past_due'].includes(a.brokers?.listing_status)).map((a: any) => ({ url: `${BASE}/mortgage-advisers/${a.slug}`, lastModified: a.updated_at ? new Date(a.updated_at) : now, priority: 0.5 })),
    ...(people.data || []).map((a: any) => ({ url: `${BASE}/agents/${a.slug}`, lastModified: a.updated_at ? new Date(a.updated_at) : now, priority: 0.6 })),
    { url: `${BASE}/360/help`, lastModified: now, priority: 0.5 },
    ...HELP_ARTICLES.map((a) => ({ url: `${BASE}/360/help/${a.slug}`, lastModified: now, priority: 0.4 })),
    ...(places.data || []).map((a: any) => ({ url: `${BASE}/place/${a.slug}`, lastModified: a.updated_at ? new Date(a.updated_at) : now, priority: 0.7 })),
    ...(guides.data || []).map((a: any) => ({ url: `${BASE}/guides/${a.slug}`, lastModified: a.updated_at ? new Date(a.updated_at) : now, priority: 0.7 })),
    ...Object.keys(out || {}).map((o) => ({ url: `${BASE}/sold-prices/area/${o}`, lastModified: now, priority: 0.5 })),
    ...Object.keys(out || {}).map((o) => ({ url: `${BASE}/area/${o}`, lastModified: now, priority: 0.5 })),
    ...streets.map((k) => ({ url: `${BASE}/street/${k}`, lastModified: now, priority: 0.4 })),
  ];
}
