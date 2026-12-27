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
import { Phone, Mail } from 'lucide-react';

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
    .select(`id, agency_id, listing_type, status, price, display_price, title, description, address_line_1, town, postcode, bedrooms, bathrooms, floor_area_sqm, property_type, latitude, longitude, created_at, price_qualifier, chain_free, new_home, previous_price, reduced_at, tenure, reception_rooms, lease_years, ground_rent_pa, service_charge_pa, open_house_start, open_house_end, property_images (url, position), agents:agency_id!inner (name, phone, email, status, logo_url)`)
    .eq('negotiator_id', p.id).eq('agents.status', 'approved').neq('status', 'withdrawn').order('created_at', { ascending: false }).limit(40);
  const listings: PropertyCardData[] = (data || []).map((x: any) => ({ ...x, images: x.property_images || [], agency_name: x.agents?.name, agency_logo: x.agents?.logo_url, agency_phone: x.agents?.phone, agency_email: x.agents?.email }));
  const [{ data: rv }, { data: st }] = await Promise.all([
    supabase.from('agency_reviews_public').select('id, rating, body, reviewer, kind, reply, created_at').eq('profile_id', p.id).order('created_at', { ascending: false }).limit(10),
    supabase.from('agency_public_stats').select('median_hours').eq('agent_id', p.agents.id).maybeSingle(),
  ]);
  const reviews = (rv || []) as PublicReview[];
  const rsum = reviews.length ? { n: reviews.length, avg_rating: reviews.reduce((n, r) => n + r.rating, 0) / reviews.length } : null;
  const first = p.full_name.split(' ')[0];
  const { data: mates } = await supabase.from('agent_profiles').select('slug, full_name, job_title').eq('agency_id', p.agents.id).eq('is_public', true).neq('id', p.id).order('full_name').limit(12);
  const colleagues = mates || [];
  const phone = p.phone || p.agents.phone;
  const glance: [string, string][] = [];
  if (p.job_title) glance.push(['Role', p.job_title]);
  if (p.branches?.name) glance.push(['Branch', p.branches.name]);
  if (p.years_experience != null) glance.push(['In property', `${p.years_experience} year${p.years_experience === 1 ? '' : 's'}`]);
  if ((p.languages || []).length > 0) glance.push(['Languages', p.languages.join(', ')]);
  if (p.qualifications) glance.push(['Qualifications', p.qualifications]);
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

  const h2 = 'text-2xl font-bold tracking-tight text-slate-900';
  return (
    <div className="min-h-screen bg-white">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="w-full px-4 pb-16 pt-6 sm:px-6 lg:px-10">
        <p className="text-sm text-slate-500"><Link href="/estate-agents" className="hover:text-slate-900">Estate agents</Link> / <Link href={`/estate-agents/${p.agents.slug}`} className="hover:text-slate-900">{p.agents.name}</Link> / <span className="text-slate-700">{p.full_name}</span></p>

        <section className="mt-4 grid gap-8 border border-slate-200 bg-white p-6 md:grid-cols-[230px_minmax(0,1fr)] lg:grid-cols-[230px_minmax(0,1fr)_320px] lg:p-8">
          <div className="aspect-[4/5] w-full max-w-[230px] overflow-hidden bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.photo_url ? <img src={p.photo_url} alt={p.full_name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-6xl font-bold text-slate-300">{p.full_name.slice(0, 1)}</div>}
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{p.full_name}</h1>
            <p className="mt-1 text-lg text-slate-600">{p.job_title ? `${p.job_title} at ` : 'At '}<Link href={`/estate-agents/${p.agents.slug}`} className="font-semibold text-teal-800 hover:underline">{p.agents.name}</Link>{p.agents.city ? `, ${p.agents.city}` : ''}</p>
            {p.bio && <p className="mt-4 max-w-[68ch] whitespace-pre-line leading-relaxed text-slate-700">{p.bio}</p>}
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              {phone && <a href={`tel:${phone}`} className="inline-flex items-center gap-2 bg-[#124E50] px-4 py-2.5 font-semibold text-white hover:opacity-90"><Phone className="h-4 w-4" />Call {first}</a>}
              {p.email && <a href={`mailto:${p.email}`} className="inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-800 hover:border-slate-900"><Mail className="h-4 w-4" />Email {first}</a>}
            </div>
          </div>
          {glance.length > 0 && (
            <div className="md:col-span-2 lg:col-span-1">
              <h2 className="text-lg font-bold text-slate-900">At a glance</h2>
              <dl className="mt-2 divide-y divide-slate-100 border-t border-slate-200 text-sm">
                {glance.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-slate-500">{k}</dt><dd className="text-right font-semibold text-slate-900">{v}</dd></div>)}
              </dl>
            </div>
          )}
        </section>

        <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-12">
            {(p.areas || []).length > 0 && (
              <section>
                <h2 className={h2}>Areas {first} covers</h2>
                <ul className="mt-3 grid max-w-3xl grid-cols-2 gap-x-6 gap-y-1.5 border-t border-slate-200 pt-3 text-slate-700 sm:grid-cols-3">{p.areas.map((a: string) => <li key={a}>{a}</li>)}</ul>
              </section>
            )}
            {([['Homes for sale', sale], ['Homes to rent', rent]] as const).map(([h, list]) => list.length > 0 && (
              <section key={h}>
                <h2 className={h2}>{h} from {first}</h2>
                <div className="mt-4 grid gap-4 2xl:grid-cols-2">{list.map((l) => <PropertyCard key={l.id} property={l} />)}</div>
              </section>
            ))}
            {listings.length === 0 && <p className="border-t border-slate-200 pt-4 text-sm text-slate-500">{first} has no properties listed right now.</p>}
            <ReviewsSection reviews={reviews} summary={rsum} title={`What customers say about ${first}`} />
            {colleagues.length > 0 && (
              <section>
                <div className="flex items-baseline justify-between gap-4"><h2 className={h2}>Also at {p.agents.name}</h2><Link href={`/estate-agents/${p.agents.slug}#team-h`} className="text-sm font-semibold text-teal-800 hover:underline">Whole team</Link></div>
                <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                  {colleagues.map((c: any) => (
                    <li key={c.slug}><Link href={`/agents/${c.slug}`} className="block border border-slate-200 bg-white px-4 py-3 hover:border-slate-900"><p className="font-semibold text-slate-900">{c.full_name}</p><p className="text-sm text-slate-500">{c.job_title || 'Estate agent'}</p></Link></li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <aside className="space-y-8 lg:self-start">
            <AskAgentForm agencyId={p.agents.id} profileId={p.id} firstName={first} replyHours={st?.median_hours != null ? Number(st.median_hours) : null} />
            <section className="border-t-2 border-slate-900 pt-3">
              <h2 className="text-lg font-bold text-slate-900">{p.agents.name}</h2>
              {p.agents.city && <p className="mt-1 text-sm text-slate-600">{p.agents.city}</p>}
              <Link href={`/estate-agents/${p.agents.slug}`} className="mt-2 inline-block text-sm font-semibold text-teal-800 hover:underline">View the agency</Link>
            </section>
          </aside>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
