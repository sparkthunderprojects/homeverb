export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, MapPin, Phone, Globe, Facebook, Linkedin, Navigation } from 'lucide-react';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { ValuationRequestForm } from '@/components/agents/valuation-request-form';
import { PublicFooter } from '@/components/layout/public-footer';
import { PropertyCard, type PropertyCardData } from '@/components/property/property-card';
import { AGENCY_COLS, agencyAddress, hostOf, type Agency } from '@/lib/agency-utils';

async function load(slug: string) {
  const supabase = createPublicClient();
  const { data } = await supabase.from('agency_directory_public').select(AGENCY_COLS).eq('slug', slug).maybeSingle();
  return { supabase, a: data as unknown as Agency | null };
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { a } = await load(params.slug);
  if (!a) return { title: 'Estate agent not found' };
  return {
    title: `${a.name}, estate agents in ${a.city ?? 'the UK'} | Homeverb`,
    description: `${a.name}${a.city ? ` in ${a.city}` : ''}: address, phone and current property listings.`,
  };
}

export default async function AgencyPage({ params }: { params: { slug: string } }) {
  const { supabase, a } = await load(params.slug);
  if (!a) notFound();

  let listings: PropertyCardData[] = [];
  if (a.agent_id) {
    const { data } = await supabase
      .from('properties')
      .select(`id, listing_type, status, price, display_price, title, description, address_line_1, town, postcode, bedrooms, bathrooms, floor_area_sqm, property_type, latitude, longitude, created_at, price_qualifier, chain_free, new_home, previous_price, reduced_at, tenure, reception_rooms, open_house_start, open_house_end, property_images (url, position), agents:agency_id!inner (name, phone, email, status)`)
      .eq('agency_id', a.agent_id)
      .eq('agents.status', 'approved')
      .neq('status', 'withdrawn')
      .order('created_at', { ascending: false })
      .limit(30);
    listings = (data || []).map((p: any) => ({ ...p, images: p.property_images || [], agency_name: p.agents?.name, agency_phone: p.agents?.phone, agency_email: p.agents?.email }));
  }

  let team: any[] = [];
  if (a.agent_id) {
    const { data: tp } = await supabase.from('agent_profiles').select('slug, full_name, job_title, photo_url').eq('agency_id', a.agent_id).eq('is_public', true).order('full_name').limit(24);
    team = tp || [];
  }
  const addr = agencyAddress(a);
  const mapsHref = `https://www.openstreetmap.org/?mlat=${a.latitude}&mlon=${a.longitude}#map=16/${a.latitude}/${a.longitude}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: a.name,
    url: a.website || undefined,
    telephone: a.phone || undefined,
    address: { '@type': 'PostalAddress', streetAddress: a.street, addressLocality: a.city, postalCode: a.postcode, addressCountry: 'GB' },
    geo: a.latitude ? { '@type': 'GeoCoordinates', latitude: a.latitude, longitude: a.longitude } : undefined,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Link href="/estate-agents" className="text-sm text-slate-500 hover:text-slate-900">← All estate agents</Link>
        <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{a.name}</h1>
              <p className="mt-1 flex items-start gap-1.5 text-slate-600"><MapPin className="mt-1 h-4 w-4 shrink-0 text-slate-400" />{addr}</p>
            </div>
            {a.claimed ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700"><BadgeCheck className="h-4 w-4" /> On Homeverb</span>
            ) : (
              <Link href={`/dashboard/claim?agency=${a.id}`} className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">Is this your agency? Claim it</Link>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            {a.phone && <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 font-medium hover:border-teal-400"><Phone className="h-4 w-4" />{a.phone}</a>}
            {a.website && <a href={a.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 font-medium hover:border-teal-400"><Globe className="h-4 w-4" />{hostOf(a.website)}</a>}
            {a.facebook_url && <a href={a.facebook_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 font-medium hover:border-teal-400"><Facebook className="h-4 w-4" />Facebook</a>}
            {a.linkedin_url && <a href={a.linkedin_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 font-medium hover:border-teal-400"><Linkedin className="h-4 w-4" />LinkedIn</a>}
            {a.latitude && <a href={mapsHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 font-medium hover:border-teal-400"><Navigation className="h-4 w-4" />View on map</a>}
          </div>
        </div>

        {team.length > 0 && (
          <section>
            <h2 className="mb-3 mt-8 text-lg font-bold text-slate-900">Meet the team</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {team.map((t) => (
                <li key={t.slug}>
                  <Link href={`/agents/${t.slug}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-teal-400">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {t.photo_url ? <img src={t.photo_url} alt="" className="h-12 w-12 rounded-full object-cover" /> : <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-400">{t.full_name.slice(0, 1)}</div>}
                    <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-900">{t.full_name}</span><span className="block truncate text-xs text-slate-500">{t.job_title || 'Estate agent'}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <h2 className="mb-3 mt-8 text-lg font-bold text-slate-900">Properties from {a.name}</h2>
        {listings.length ? (
          <div className="flex flex-col gap-4">{listings.map((p) => <PropertyCard key={p.id} property={p} />)}</div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            {a.claimed ? 'No properties listed right now.' : 'This agency hasn’t listed properties on Homeverb yet.'}
          </div>
        )}
        <p className="mt-6 text-xs text-slate-400">Business details from Overture Maps (CDLA-Permissive-2.0), prepared by OneGTM. They may be out of date; agents can claim a listing to correct it.</p>
        {a.agent_id && <div className="mx-auto mt-10 max-w-3xl px-4 sm:px-6"><ValuationRequestForm agencyId={a.agent_id} agencyName={a.name} /></div>}
      </main>
      <PublicFooter />
    </div>
  );
}
