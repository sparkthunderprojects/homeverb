export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, Check, Globe, Mail, MapPin, Navigation, Phone } from 'lucide-react';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { PropertyCard, type PropertyCardData } from '@/components/property/property-card';
import { ValuationRequestForm } from '@/components/agents/valuation-request-form';
import { OpenNow } from '@/components/agents/open-now';
import { ChatButton } from '@/components/chat/chat-widget';
import { Suspense } from 'react';
import { AgencyListings } from '@/components/agents/agency-listings';
import { AgencyBeacon } from '@/components/agents/agency-beacon';
import { AreaMarket } from '@/components/agents/area-market';
import { ReviewsSection, type PublicReview } from '@/components/agents/reviews-section';
import { AGENCY_COLS, agencyAddress, hostOf, type Agency } from '@/lib/agency-utils';
import { DAYS, cleanHours, hasHours, videoEmbed } from '@/lib/agency-profile';

async function load(slug: string) {
  const supabase = createPublicClient();
  const { data } = await supabase.from('agency_directory_public').select(AGENCY_COLS).eq('slug', slug).maybeSingle();
  const a = data as unknown as Agency | null;
  let rich: any = null;
  let stats: any = null;
  let reviews: PublicReview[] = [];
  let rsum: any = null;
  if (a?.agent_id) {
    const [{ data: r }, { data: st }, { data: rv }, { data: rs }] = await Promise.all([
      supabase.from('agents').select('name, status, phone, email, website, logo_url, cover_url, tagline, about, services, areas, memberships, founded_year, opening_hours, facebook_url, instagram_url, linkedin_url, how_we_sell, video_url, gallery, sales_fee, lettings_fee, featured_property_id').eq('id', a.agent_id).maybeSingle(),
      supabase.from('agency_public_stats').select('for_sale, to_rent, median_hours, team_size').eq('agent_id', a.agent_id).maybeSingle(),
      supabase.from('agency_reviews_public').select('id, rating, body, reviewer, kind, reply, created_at').eq('agency_id', a.agent_id).order('created_at', { ascending: false }).limit(20),
      supabase.from('agency_review_summary').select('n, avg_rating').eq('agency_id', a.agent_id).maybeSingle(),
    ]);
    rich = r; stats = st; reviews = (rv || []) as PublicReview[]; rsum = rs;
  }
  return { supabase, a, rich, stats, reviews, rsum };
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { a, rich } = await load(params.slug);
  if (!a) return { title: 'Estate agent not found' };
  const desc = (rich?.tagline ? `${rich.tagline}. ` : '') + (rich?.about ? String(rich.about).replace(/\s+/g, ' ').slice(0, 150) : `${a.name}${a.city ? ` in ${a.city}` : ''}: address, phone and current property listings.`);
  return {
    title: `${a.name}, estate agents in ${a.city ?? 'the UK'} | Homeverb`,
    description: desc.slice(0, 300),
    alternates: { canonical: `/estate-agents/${a.slug}` },
    openGraph: { title: a.name, description: desc.slice(0, 200), images: rich?.cover_url ? [rich.cover_url] : rich?.logo_url ? [rich.logo_url] : undefined },
  };
}

export default async function AgencyPage({ params }: { params: { slug: string } }) {
  const { supabase, a, rich, stats, reviews, rsum } = await load(params.slug);
  if (!a) notFound();

  let listings: PropertyCardData[] = [];
  if (a.agent_id) {
    const { data } = await supabase
      .from('properties')
      .select(`id, listing_type, status, price, display_price, title, description, address_line_1, town, postcode, bedrooms, bathrooms, floor_area_sqm, property_type, latitude, longitude, created_at, price_qualifier, chain_free, new_home, previous_price, reduced_at, tenure, reception_rooms, open_house_start, open_house_end, property_images (url, position), agents:agency_id!inner (name, phone, email, status, logo_url)`)
      .eq('agency_id', a.agent_id)
      .eq('agents.status', 'approved')
      .neq('status', 'withdrawn')
      .order('created_at', { ascending: false })
      .limit(30);
    listings = (data || []).map((p: any) => ({ ...p, images: p.property_images || [], agency_name: p.agents?.name, agency_logo: p.agents?.logo_url, agency_phone: p.agents?.phone, agency_email: p.agents?.email }));
  }
  let team: any[] = [];
  if (a.agent_id) {
    const { data: tp } = await supabase.from('agent_profiles').select('slug, full_name, job_title, photo_url, areas, phone, email').eq('agency_id', a.agent_id).eq('is_public', true).order('full_name').limit(60);
    team = tp || [];
  }

  const phone = rich?.phone || a.phone;
  const website = rich?.website || a.website;
  const facebook = rich?.facebook_url || a.facebook_url;
  const linkedin = rich?.linkedin_url || a.linkedin_url;
  const instagram = rich?.instagram_url as string | null;
  const hours = cleanHours(rich?.opening_hours);
  const addr = agencyAddress(a);
  const mapsHref = a.latitude ? `https://www.openstreetmap.org/?mlat=${a.latitude}&mlon=${a.longitude}#map=16/${a.latitude}/${a.longitude}` : '';
  const sale = listings.filter((p: any) => p.listing_type === 'sale');
  const rent = listings.filter((p: any) => p.listing_type === 'rent');
  const services: string[] = rich?.services || [];
  const areas: string[] = rich?.areas || [];
  const memberships: string[] = rich?.memberships || [];
  const how: string[] = rich?.how_we_sell || [];
  const gallery: string[] = rich?.gallery || [];
  const embed = videoEmbed(rich?.video_url);
  const hasFees = !!(rich?.sales_fee || rich?.lettings_fee);
  const aboutParas = String(rich?.about || '').split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: a.name,
    url: website || undefined,
    description: rich?.tagline || undefined,
    image: rich?.cover_url || undefined,
    logo: rich?.logo_url || undefined,
    telephone: phone || undefined,
    email: rich?.email || undefined,
    foundingDate: rich?.founded_year ? String(rich.founded_year) : undefined,
    areaServed: areas.length ? areas : undefined,
    sameAs: [facebook, linkedin, instagram].filter(Boolean),
    address: { '@type': 'PostalAddress', streetAddress: a.street, addressLocality: a.city, postalCode: a.postcode, addressCountry: 'GB' },
    geo: a.latitude ? { '@type': 'GeoCoordinates', latitude: a.latitude, longitude: a.longitude } : undefined,
    aggregateRating: rsum && rsum.n >= 3 ? { '@type': 'AggregateRating', ratingValue: Number(rsum.avg_rating), reviewCount: rsum.n } : undefined,
    openingHoursSpecification: DAYS.filter((d) => hours[d.key]).map((d) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: d.label, opens: hours[d.key]!.open, closes: hours[d.key]!.close })),
  };

  const facts: [string, string][] = [];
  if (a.claimed && stats) {
    if (stats.for_sale > 0) facts.push([String(stats.for_sale), 'homes for sale']);
    if (stats.to_rent > 0) facts.push([String(stats.to_rent), 'homes to rent']);
    if (stats.median_hours != null) facts.push([`${Number(stats.median_hours)} h`, 'typical reply to an enquiry']);
    if (stats.team_size > 0) facts.push([String(stats.team_size), stats.team_size === 1 ? 'person on the team' : 'people on the team']);
  }
  if (rsum && rsum.n > 0) facts.unshift([`${Number(rsum.avg_rating).toFixed(1)} of 5`, `from ${rsum.n} review${rsum.n === 1 ? '' : 's'}`]);
  if (rich?.founded_year) facts.push([String(rich.founded_year), 'year founded']);

  const btn = 'inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-slate-900';
  const h2 = 'text-2xl font-bold tracking-tight text-slate-900';

  return (
    <div className="min-h-screen bg-white">
      <PublicNav />
      {a.agent_id && a.claimed && <AgencyBeacon agencyId={a.agent_id} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="relative h-44 w-full overflow-hidden bg-[#124E50] sm:h-64">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {rich?.cover_url && <img src={rich.cover_url} alt="" className="h-full w-full object-cover" />}
        {rich?.cover_url && <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />}
      </div>

      <main className="w-full px-4 pb-16 sm:px-6 lg:px-10">
        <div className="relative z-10 -mt-12 flex flex-wrap items-end gap-5 sm:-mt-14">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center border border-slate-200 bg-white sm:h-28 sm:w-28">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {rich?.logo_url ? <img src={rich.logo_url} alt={`${a.name} logo`} className="max-h-full max-w-full object-contain p-2" /> : <span className="text-3xl font-bold text-[#124E50]">{a.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}</span>}
          </div>
          <div className="min-w-0 flex-1 pb-1 pt-14 sm:pt-0">
            <Link href="/estate-agents" className="text-sm text-slate-500 hover:text-slate-900">All estate agents</Link>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-3xl">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{a.name}</h1>
            {rich?.tagline && <p className="mt-2 text-lg text-slate-700">{rich.tagline}</p>}
            <p className="mt-2 flex items-start gap-1.5 text-slate-600"><MapPin className="mt-1 h-4 w-4 shrink-0 text-slate-400" />{addr}</p>
          </div>
          {a.claimed ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><BadgeCheck className="h-5 w-5" /> Managed by the agency on Homeverb</span>
          ) : (
            <Link href={`/dashboard/claim?agency=${a.id}`} className="bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">Is this your agency? Claim it</Link>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {phone && <a href={`tel:${phone}`} data-track="call" className="inline-flex items-center gap-2 bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"><Phone className="h-4 w-4" />{phone}</a>}
          {a.agent_id && a.claimed && <ChatButton agencyId={a.agent_id} agencyName={a.name} logo={rich?.logo_url} />}
          {a.agent_id && <a href="#valuation" data-track="valuation_start" className={btn}>Request a free valuation</a>}
          {rich?.email && <a href={`mailto:${rich.email}`} data-track="email" className={btn}><Mail className="h-4 w-4" />Email</a>}
          {website && <a href={website} data-track="website" target="_blank" rel="noopener noreferrer nofollow" className={btn}><Globe className="h-4 w-4" />{hostOf(website)}</a>}
          {mapsHref && <a href={mapsHref} data-track="directions" target="_blank" rel="noopener noreferrer" className={btn}><Navigation className="h-4 w-4" />Directions</a>}
        </div>

        {facts.length > 0 && (
          <dl className="mt-8 grid grid-cols-2 border-y border-slate-200 sm:grid-cols-3 lg:grid-cols-5">
            {facts.map(([v, l], i) => (
              <div key={l} className={`flex flex-col-reverse justify-end py-4 pr-4 ${i > 0 ? 'sm:border-l sm:border-slate-200 sm:pl-5' : ''}`}>
                <dt className="text-sm text-slate-500">{l}</dt>
                <dd className="text-3xl font-bold text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-7 gap-y-1 border-b border-slate-200 text-sm font-semibold text-slate-600">
          {[aboutParas.length > 0 && ['#about-h', 'About'], team.length > 0 && ['#team-h', `Team (${team.length})`], hasFees && ['#fees', 'Fees'], ['#props-h', `Homes${listings.length ? ` (${listings.length})` : ''}`], (services.length > 0 || areas.length > 0) && ['#areas', 'Areas'], (rsum && rsum.n > 0) && ['#reviews-h', 'Reviews']].filter(Boolean).map((x) => { const [href, label] = x as [string, string]; return <a key={href} href={href} className="-mb-px scroll-mt-24 border-b-2 border-transparent py-3 hover:border-slate-900 hover:text-slate-900">{label}</a>; })}
        </nav>

        <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-12">
            {aboutParas.length > 0 && (
              <section aria-labelledby="about-h">
                <h2 id="about-h" className={h2}>About {a.name}</h2>
                <div className="mt-3 max-w-[68ch] space-y-4 text-[17px] leading-relaxed text-slate-700">{aboutParas.map((t, i) => <p key={i}>{t}</p>)}</div>
              </section>
            )}


            {gallery.length > 0 && (
              <section aria-label="Photos of the agency">
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {gallery.slice(0, 6).map((g, i) => (
                    <li key={g} className={`overflow-hidden bg-slate-100 ${i === 0 ? 'col-span-2 row-span-2 aspect-[4/3] sm:aspect-auto' : 'aspect-[4/3]'}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={g} alt={`${a.name}, photo ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {embed && (
              <section aria-label="Introduction video">
                <div className="aspect-video w-full overflow-hidden bg-slate-100">
                  <iframe src={embed} title={`Introduction to ${a.name}`} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="h-full w-full border-0" />
                </div>
              </section>
            )}

            {team.length > 0 && (
              <section aria-labelledby="team-h" className="scroll-mt-24">
                <h2 id="team-h" className={h2}>Meet the team</h2>
                <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                  {team.map((t) => (
                    <li key={t.slug} className="border border-slate-200 bg-white">
                      <Link href={`/agents/${t.slug}`} className="group block">
                        <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {t.photo_url ? <img src={t.photo_url} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-4xl font-bold text-slate-300">{t.full_name?.[0]}</div>}
                        </div>
                        <div className="px-4 pt-3">
                          <p className="font-semibold text-slate-900 group-hover:underline">{t.full_name}</p>
                          <p className="text-sm text-slate-500">{t.job_title || 'Estate agent'}</p>
                          {(t.areas || []).length > 0 && <p className="mt-1 text-xs text-slate-400">{t.areas.slice(0, 3).join(', ')}</p>}
                        </div>
                      </Link>
                      <p className="flex gap-4 px-4 pb-3 pt-2 text-sm font-semibold text-teal-800">
                        {(t.phone || phone) && <a href={`tel:${t.phone || phone}`} className="hover:underline">Call</a>}
                        {t.email && <a href={`mailto:${t.email}`} className="hover:underline">Email</a>}
                        <Link href={`/agents/${t.slug}`} className="hover:underline">Profile</Link>
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(how.length > 0 || hasFees) && (
              <section id="fees" className="grid scroll-mt-24 gap-8 sm:grid-cols-2" aria-label="How we sell and our fees">
                {how.length > 0 && (
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">When you sell or let with us</h2>
                    <ul className="mt-2 space-y-1.5 border-t border-slate-200 pt-3 text-slate-700">{how.map((x) => <li key={x} className="flex items-start gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />{x}</li>)}</ul>
                  </div>
                )}
                {hasFees && (
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Our fees</h2>
                    <dl className="mt-2 divide-y divide-slate-100 border-t border-slate-200 text-slate-700">
                      {rich?.sales_fee && <div className="py-2"><dt className="text-sm text-slate-500">Selling your home</dt><dd className="font-semibold text-slate-900">{rich.sales_fee}</dd></div>}
                      {rich?.lettings_fee && <div className="py-2"><dt className="text-sm text-slate-500">Letting your property</dt><dd className="font-semibold text-slate-900">{rich.lettings_fee}</dd></div>}
                    </dl>
                    <p className="mt-1 text-xs text-slate-400">As stated by the agency. Ask for a written quote.</p>
                  </div>
                )}
              </section>
            )}

            <section aria-labelledby="props-h" className="scroll-mt-24">
              <h2 id="props-h" className={h2}>Properties from {a.name}</h2>
              {listings.length === 0 ? (
                <p className="mt-3 border-t border-slate-200 pt-4 text-sm text-slate-500">{a.claimed ? 'No properties listed right now.' : 'This agency has not listed properties on Homeverb yet.'}</p>
              ) : (
                <div className="mt-4"><AgencyListings listings={listings} featuredId={rich?.featured_property_id || null} /></div>
              )}
            </section>

            {(services.length > 0 || areas.length > 0) && (
              <section id="areas" className="grid scroll-mt-24 gap-8 sm:grid-cols-2">
                {services.length > 0 && (
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">What we do</h2>
                    <ul className="mt-2 divide-y divide-slate-100 border-t border-slate-200 text-slate-700">{services.map((x) => <li key={x} className="py-2">{x}</li>)}</ul>
                  </div>
                )}
                {areas.length > 0 && (
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Areas we cover</h2>
                    <p className="mt-2 border-t border-slate-200 pt-2 leading-relaxed text-slate-700">{areas.join(', ')}</p>
                  </div>
                )}
              </section>
            )}

            {areas.length > 0 && <Suspense fallback={null}><AreaMarket areas={areas} /></Suspense>}

            <ReviewsSection reviews={reviews} summary={rsum} title={`What customers say about ${a.name}`} />

          </div>

          <aside className="space-y-8 lg:self-start">
            {a.agent_id && <div id="valuation" className="scroll-mt-24"><ValuationRequestForm agencyId={a.agent_id} agencyName={a.name} /></div>}
            <section className="border-t-2 border-slate-900 pt-3">
              <h2 className="text-lg font-bold text-slate-900">Visit or call</h2>
              <p className="mt-2 text-slate-700">{addr}</p>
              {hasHours(hours) && <div className="mt-2"><OpenNow hours={hours} /></div>}
              {hasHours(hours) && (
                <table className="mt-3 w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    {DAYS.map(({ key, label }) => (
                      <tr key={key}><th scope="row" className="py-1.5 text-left font-normal text-slate-500">{label}</th><td className="py-1.5 text-right text-slate-800">{hours[key] ? `${hours[key]!.open} to ${hours[key]!.close}` : 'Closed'}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
              {(facebook || instagram || linkedin) && (
                <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {facebook && <a href={facebook} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-teal-800 underline underline-offset-4">Facebook</a>}
                  {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-teal-800 underline underline-offset-4">Instagram</a>}
                  {linkedin && <a href={linkedin} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-teal-800 underline underline-offset-4">LinkedIn</a>}
                </p>
              )}
            </section>
            {memberships.length > 0 && (
              <section className="border-t-2 border-slate-900 pt-3">
                <h2 className="text-lg font-bold text-slate-900">Memberships and protection</h2>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">{memberships.map((m) => <li key={m} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />{m}</li>)}</ul>
                <p className="mt-2 text-xs text-slate-400">Stated by the agency. Ask to see proof.</p>
              </section>
            )}
          </aside>
        </div>

        <p className="mt-12 text-xs text-slate-400">Address and directory details from Overture Maps (CDLA-Permissive-2.0), prepared by OneGTM. They may be out of date; agents can claim a listing to correct it.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
