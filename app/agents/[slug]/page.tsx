export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { PropertyCard, type PropertyCardData } from '@/components/property/property-card';
import { SITE_URL } from '@/lib/site';
import { AskAgentForm } from '@/components/agents/ask-agent-form';
import { ReviewsSection, type PublicReview } from '@/components/agents/reviews-section';
import { Phone, Mail, MapPin, Languages, Award } from 'lucide-react';

async function load(slug: string) {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('agent_profiles')
    .select('*, agents:agency_id (id, name, slug, phone, city, status), branches:branch_id (name)')
    .eq('slug', slug).eq('is_public', true).maybeSingle();
  return { supabase, p: data as any };
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { p } = await load(params.slug);
  if (!p || p.agents?.status !== 'approved') return { title: 'Agent not found' };
  const title = `${p.full_name}${p.job_title ? `, ${p.job_title}` : ''} at ${p.agents.name} | Homeverb`;
  const where = (p.areas || []).slice(0, 3).join(', ') || p.agents.city || '';
  const description = (p.bio || `${p.full_name} is an estate agent at ${p.agents.name}${where ? ` covering ${where}` : ''}. See their current properties for sale and to rent.`).slice(0, 160);
  return { title, description, alternates: { canonical: `${SITE_URL}/agents/${p.slug}` }, openGraph: { title, description, images: p.photo_url ? [p.photo_url] : [] } };
}

export default async function AgentProfilePage({ params }: { params: { slug: string } }) {
  const { supabase, p } = await load(params.slug);
  if (!p || p.agents?.status !== 'approved') notFound();

  const { data } = await supabase
    .from('properties')
    .select(`id, agency_id, listing_type, status, price, display_price, title, description, address_line_1, town, postcode, bedrooms, bathrooms, floor_area_sqm, property_type, latitude, longitude, created_at, price_qualifier, chain_free, new_home, previous_price, reduced_at, tenure, reception_rooms, lease_years, ground_rent_pa, service_charge_pa, open_house_start, open_house_end, property_images (url, position), agents:agency_id!inner (name, phone, email, status)`)
    .eq('negotiator_id', p.id).eq('agents.status', 'approved').neq('status', 'withdrawn').order('created_at', { ascending: false }).limit(40);
  const listings: PropertyCardData[] = (data || []).map((x: any) => ({ ...x, images: x.property_images || [], agency_name: x.agents?.name, agency_phone: x.agents?.phone, agency_email: x.agents?.email }));
  const [{ data: rv }, { data: st }] = await Promise.all([
    supabase.from('agency_reviews_public').select('id, rating, body, reviewer, kind, reply, created_at').eq('profile_id', p.id).order('created_at', { ascending: false }).limit(10),
    supabase.from('agency_public_stats').select('median_hours').eq('agent_id', p.agents.id).maybeSingle(),
  ]);
  const reviews = (rv || []) as PublicReview[];
  const rsum = reviews.length ? { n: reviews.length, avg_rating: reviews.reduce((n, r) => n + r.rating, 0) / reviews.length } : null;
  const first = p.full_name.split(' ')[0];
  const sale = listings.filter((l) => l.listing_type === 'sale');
  const rent = listings.filter((l) => l.listing_type === 'rent');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: p.full_name,
    jobTitle: p.job_title || undefined,
    image: p.photo_url || undefined,
    telephone: p.phone || undefined,
    email: p.email || undefined,
    url: `${SITE_URL}/agents/${p.slug}`,
    knowsAbout: (p.areas || []).length ? p.areas : undefined,
    knowsLanguage: (p.languages || []).length ? p.languages : undefined,
    aggregateRating: rsum && rsum.n >= 3 ? { '@type': 'AggregateRating', ratingValue: Math.round(rsum.avg_rating * 10) / 10, reviewCount: rsum.n } : undefined,
    worksFor: { '@type': 'RealEstateAgent', name: p.agents.name, url: `${SITE_URL}/estate-agents/${p.agents.slug}`, telephone: p.agents.phone || undefined },
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col gap-5 sm:flex-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.photo_url ? <img src={p.photo_url} alt={p.full_name} className="h-32 w-32 shrink-0 rounded-2xl object-cover" /> : <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-4xl font-bold text-slate-300">{p.full_name.slice(0, 1)}</div>}
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{p.full_name}</h1>
              <p className="text-slate-600">{[p.job_title, p.branches?.name].filter(Boolean).join(' · ')}</p>
              <p className="mt-0.5 text-sm text-slate-600">at <Link href={`/estate-agents/${p.agents.slug}`} className="font-semibold text-teal-700 hover:underline">{p.agents.name}</Link></p>
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                {(p.phone || p.agents.phone) && <a href={`tel:${p.phone || p.agents.phone}`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-3 py-2 font-semibold text-white"><Phone className="h-4 w-4" />{p.phone || p.agents.phone}</a>}
                {p.email && <a href={`mailto:${p.email}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 font-medium text-slate-700"><Mail className="h-4 w-4" />Email</a>}
              </div>
              <dl className="mt-4 grid gap-1.5 text-sm text-slate-600">
                {(p.areas || []).length > 0 && <div className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><span>Covers {p.areas.join(', ')}</span></div>}
                {(p.languages || []).length > 0 && <div className="flex items-start gap-2"><Languages className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><span>Speaks {p.languages.join(', ')}</span></div>}
                {(p.qualifications || p.years_experience != null) && <div className="flex items-start gap-2"><Award className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><span>{[p.years_experience != null ? `${p.years_experience} years in property` : null, p.qualifications].filter(Boolean).join(' · ')}</span></div>}
              </dl>
            </div>
          </div>
          {p.bio && <p className="mt-5 whitespace-pre-line border-t border-slate-100 pt-5 text-sm leading-relaxed text-slate-700">{p.bio}</p>}
        </div>

        <div className="mt-2 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
        {([['Homes for sale', sale], ['Homes to rent', rent]] as const).map(([h, list]) => list.length > 0 && (
          <section key={h}>
            <h2 className="mb-3 mt-8 text-lg font-bold text-slate-900">{h} from {p.full_name.split(' ')[0]}</h2>
            <div className="flex flex-col gap-4">{list.map((l) => <PropertyCard key={l.id} property={l} />)}</div>
          </section>
        ))}
        {listings.length === 0 && <p className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">{p.full_name.split(' ')[0]} has no properties listed right now.</p>}
            <div className="mt-10"><ReviewsSection reviews={reviews} summary={rsum} title={`What customers say about ${first}`} /></div>
          </div>
          <aside className="mt-8 lg:sticky lg:top-24 lg:self-start"><AskAgentForm agencyId={p.agents.id} profileId={p.id} firstName={first} replyHours={st?.median_hours != null ? Number(st.median_hours) : null} /></aside>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
