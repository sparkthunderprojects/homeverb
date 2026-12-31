export const runtime = 'edge';
import type { Metadata } from 'next';
import { Suspense, cache } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { StatusBadge } from '@/components/property/status-badge';
import { CompareBarWrapper } from '@/components/property/compare-bar-wrapper';
import { PropertyGallery } from '@/components/property/property-gallery';
import { EnquiryForm } from '@/components/property/enquiry-form';
import { ChatButton } from '@/components/chat/chat-widget';
import { OfferForm } from '@/components/property/offer-form';
import { AreaPriceBox } from '@/components/hpi/area-price-box';
import { SoldNearby } from '@/components/sold/sold-nearby';
import { SoldHistory } from '@/components/sold/sold-history';
import { PriceInsights } from '@/components/property/price-insights';
import { CostToBuy } from '@/components/property/cost-to-buy';
import { OfferPlanner } from '@/components/property/offer-planner';
import { AreaChecks } from '@/components/property/area-checks';
import { NearbyPlaces } from '@/components/property/nearby-places';
import { TravelTimes } from '@/components/property/travel-times';
import { NearbyJobs } from '@/components/property/nearby-jobs';
import { RelocatingLink } from '@/components/property/relocating-link';
import { BroadbandBox } from '@/components/property/broadband-box';
import { CouncilTaxBox } from '@/components/property/council-tax-box';
import { ResponseBadge } from '@/components/property/response-badge';
import { AddToShortlist } from '@/components/shortlist/add-to-shortlist';
import { AskProperty } from '@/components/property/ask-property';
import { PriceHistory, LeaseBox, OpenHouse, RentVsArea } from '@/components/property/listing-extras';
import { SITE_URL } from '@/lib/site';
import { loadInsights } from '@/lib/insights';
import { FileText as ReportIcon } from 'lucide-react';
import { MortgageCheck } from '@/components/property/mortgage-check';
import { RentalYield } from '@/components/property/rental-yield';
import { ListingTabs } from '@/components/property/listing-tabs';
import { loadMortgageData } from '@/lib/mortgage-data';
import { ShareBar } from '@/components/property/share-bar';
import { NextSteps } from '@/components/property/next-steps-server';
import { StreetLink } from '@/components/property/street-link';
import { MapView } from '@/components/property/map-view';
import { PropertyStrip } from '@/components/property/property-strip';
import { MobileContactBar } from '@/components/property/mobile-contact-bar';
import { TrackView } from '@/components/property/saved-provider';
import { formatMoney, formatPrice, shortDate } from '@/lib/property-utils';
import { StudentFacts } from '@/components/student/rooms-table';
import { NearbyUniversities } from '@/components/student/nearby-universities';
import { Bed, Bath, Maximize, MapPin, Building2, Sofa, Calendar, Gauge, Landmark, Video, FileText, Box, Check } from 'lucide-react';

const SELECT = `*, property_images (id, url, caption, position), branches (id, name), agents:agency_id (id, name, phone, email, logo_url, accepts_online_offers), negotiator:negotiator_id (id, slug, full_name, job_title, photo_url, phone, is_public), property_rooms (id, label, room_type, rent_pw, units, units_available, size_sqm, ensuite, bills_included, available_from, tenancy_months, sort)`;

// React cache: the page and its metadata share one lookup instead of asking twice.
const load = cache(async (id: string) => {
  const supabase = createPublicClient();
  const { data } = await supabase.from('properties').select(SELECT).eq('id', id).maybeSingle();
  return { supabase, property: data as any };
});

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const { property: p } = await load(params.id);
  if (!p) return { title: 'Property not found' };
  const where = [p.town, p.postcode].filter(Boolean).join(', ');
  const title = `${p.title || 'Property'} ${where ? `in ${where}` : ''} | ${formatPrice(p)}`.trim();
  const desc = (p.description || `${p.bedrooms ?? ''} bed ${p.property_type ?? 'property'} ${p.listing_type === 'rent' ? 'to rent' : 'for sale'} in ${where}`).slice(0, 160);
  const img = p.property_images?.slice().sort((a: any, b: any) => a.position - b.position)[0]?.url;
  return { title, description: desc, openGraph: { title, description: desc, images: img ? [img] : [] } };
}

const Row = ({ label, value, Icon }: { label: string; value: React.ReactNode; Icon?: typeof Landmark }) => (
  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
    <dt className="flex items-center gap-2 text-sm text-slate-600">{Icon && <Icon className="h-4 w-4 text-slate-400" />}{label}</dt>
    <dd className="text-sm font-medium capitalize text-slate-900">{value}</dd>
  </div>
);

export default async function PropertyDetailPage({ params, searchParams }: { params: { id: string }; searchParams?: { relocating?: string } }) {
  const { supabase, property } = await load(params.id);
  if (!property) notFound();
  if (property.market === 'commercial') redirect(`/commercial/properties/${property.id}`);

  const isSale = property.listing_type === 'sale';
  // similar homes: same listing type & town (fallback any), close in price
  let sim = supabase.from('properties').select('id').neq('id', property.id).neq('status', 'withdrawn').eq('market', 'residential').eq('listing_type', property.listing_type);
  // a feed listing can arrive without a town: fall back to its postcode district so we never show homes from another part of the country
  const outward = (property.postcode || '').trim().split(/\s+/)[0];
  const canMatch = Boolean(property.town || outward);
  if (property.town) sim = sim.eq('town', property.town);
  else if (outward) sim = sim.ilike('postcode', `${outward} %`);

  // Everything the page needs beyond the home itself is asked for at the same time, not one after another.
  const [{ data: history }, ratioRes, compRes, insights, mortgageData, { data: similar }] = await Promise.all([
    supabase.from('property_price_history').select('kind, price, status, recorded_at').eq('property_id', property.id).order('recorded_at', { ascending: true }),
    property.postcode && property.listing_type === 'sale' ? supabase.rpc('sector_asking_ratio', { p_postcode: property.postcode }, { get: true }) : Promise.resolve({ data: null }),
    property.listing_type === 'rent' && property.town && property.price
      ? supabase.from('properties').select('price').eq('listing_type', 'rent').eq('status', 'available').eq('town', property.town).eq('bedrooms', property.bedrooms ?? -1).neq('id', property.id).not('price', 'is', null).limit(60)
      : Promise.resolve({ data: null }),
    loadInsights(property),
    isSale ? loadMortgageData() : Promise.resolve(null as any),
    canMatch ? sim.limit(8) : Promise.resolve({ data: [] as { id: string }[] }),
  ]);
  const ratio = Array.isArray((ratioRes as any).data) && (ratioRes as any).data[0] ? (ratioRes as any).data[0] : null;
  const comps: number[] = ((compRes as any).data || []).map((r: any) => Number(r.price)).filter(Boolean);

  const images = (property.property_images || []).sort((a: any, b: any) => a.position - b.position);
  const features: string[] = Array.isArray(property.features) ? property.features : [];
  const agent = Array.isArray(property.agents) ? property.agents[0] : property.agents;
  const branch = Array.isArray(property.branches) ? property.branches[0] : property.branches;
  const fullAddress = [property.address_line_1, property.address_line_2, property.town, property.county, property.postcode].filter(Boolean).join(', ');
  const sqft = property.floor_area_sqm ? Math.round(property.floor_area_sqm * 10.764) : null;
  const ppsf = sqft && property.price && property.listing_type === 'sale' ? Math.round(property.price / sqft) : null;
  const reduced = property.previous_price && property.price && property.previous_price > property.price;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title,
    description: property.description,
    url: `${SITE_URL}/properties/${property.id}`,
    image: images.map((i: any) => i.url).slice(0, 5),
    offers: property.price ? { '@type': 'Offer', price: property.price, priceCurrency: 'GBP' } : undefined,
    address: { '@type': 'PostalAddress', streetAddress: property.address_line_1, addressLocality: property.town, postalCode: property.postcode, addressCountry: 'GB' },
  };

  const mapProps = [{
    id: property.id, title: property.title, price: property.price, display_price: property.display_price,
    listing_type: property.listing_type, status: property.status, property_type: property.property_type,
    bedrooms: property.bedrooms, bathrooms: property.bathrooms, town: property.town, postcode: property.postcode,
    address_line_1: property.address_line_1, latitude: property.latitude ?? null, longitude: property.longitude ?? null,
    images,
  }];

  // One rate for every payment figure on the page: the Bank of England UK average for a 2-year fix at 90% loan to value (the mortgage check's own starting point).
  const defaultRate: number | undefined = isSale && mortgageData ? mortgageData.boeRates.rates[2][90] : undefined;

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav wide />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TrackView id={property.id} />

      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between gap-3 text-sm text-slate-500 print:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <Link href="/properties" className="hover:text-slate-900">← Back to results</Link>
            <span>/</span>
            <span className="truncate text-slate-700">{property.title || 'Property'}</span>
          </div>
        </div>

        <PropertyGallery images={images} title={property.title || 'Property'} />

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <StatusBadge status={property.status} />
                <span className="text-sm font-medium text-slate-500">{isSale ? 'For sale' : 'To rent'}</span>
                {reduced && <span className="rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">Reduced{property.reduced_at ? ` on ${shortDate(property.reduced_at)}` : ''}</span>}
                {property.new_home && <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">New home</span>}
                {property.chain_free && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 ring-1 ring-slate-300">Chain free</span>}
              </div>
              {property.price_qualifier && <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{property.price_qualifier}</p>}
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                {formatPrice(property)}
                {reduced && <span className="ml-3 text-base font-medium text-red-600">was <span className="line-through">{formatMoney(property.previous_price)}</span></span>}
              </h1>
              <h2 className="mt-1 text-lg text-slate-700">{property.title || 'Untitled Property'}</h2>
              <div className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><span>{fullAddress}</span>
              </div>
              <div className="mt-4"><ShareBar id={property.id} title={property.title || 'Property on Homeverb'} /></div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-5">
              {property.bedrooms != null && <div className="flex flex-col items-center text-center"><Bed className="mb-1 h-5 w-5 text-slate-400" /><span className="text-lg font-semibold">{property.bedrooms}</span><span className="text-xs text-slate-500">Bedrooms</span></div>}
              {property.bathrooms != null && <div className="flex flex-col items-center text-center"><Bath className="mb-1 h-5 w-5 text-slate-400" /><span className="text-lg font-semibold">{property.bathrooms}</span><span className="text-xs text-slate-500">Bathrooms</span></div>}
              {property.reception_rooms != null && <div className="flex flex-col items-center text-center"><Sofa className="mb-1 h-5 w-5 text-slate-400" /><span className="text-lg font-semibold">{property.reception_rooms}</span><span className="text-xs text-slate-500">Receptions</span></div>}
              {sqft != null && <div className="flex flex-col items-center text-center"><Maximize className="mb-1 h-5 w-5 text-slate-400" /><span className="text-lg font-semibold">{sqft.toLocaleString()}</span><span className="text-xs text-slate-500">sq ft ({property.floor_area_sqm} sqm)</span></div>}
              {property.property_type && <div className="flex flex-col items-center text-center"><Building2 className="mb-1 h-5 w-5 text-slate-400" /><span className="text-sm font-semibold capitalize">{property.property_type}</span><span className="text-xs text-slate-500">Type</span></div>}
            </div>

            {(property.video_url || property.floorplan_url || property.virtual_tour_url) && (
              <div className="flex flex-wrap gap-2">
                {property.video_url && <a href={property.video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"><Video className="h-4 w-4" /> Watch video</a>}
                {property.floorplan_url && <a href={property.floorplan_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"><FileText className="h-4 w-4" /> Floorplan</a>}
                {property.virtual_tour_url && <a href={property.virtual_tour_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"><Box className="h-4 w-4" /> Virtual tour</a>}
              </div>
            )}

            <ListingTabs tabs={[
              { id: 'overview', label: 'Overview', content: (<>
            {features.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Key features</h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {features.map((f, i) => <li key={i} className="flex items-start gap-2 text-sm text-slate-700"><Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />{f}</li>)}
                </ul>
              </div>
            )}

            {property.student_let && <StudentFacts p={property} rooms={property.property_rooms || []} />}

            {property.description && (
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Description</h3>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{property.description}</p>
              </div>
            )}

            <OpenHouse p={property} />
            <LeaseBox p={property} />
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Property details</h3>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                {property.tenure && <Row label="Tenure" value={property.tenure} Icon={Landmark} />}
                {property.tenure === 'leasehold' && property.lease_years != null && <Row label="Lease remaining" value={`${property.lease_years} years`} />}
                {property.epc_rating && <Row label="EPC rating" value={property.epc_rating} Icon={Gauge} />}
                {property.council_tax_band && <Row label="Council tax" value={`Band ${property.council_tax_band}`} Icon={Landmark} />}
                {ppsf && <Row label="Price per sq ft" value={`£${ppsf.toLocaleString()}`} />}
                {property.plot_size_sqm != null && <Row label="Plot size" value={`${property.plot_size_sqm} sqm`} />}
                {!isSale && property.furnished && <Row label="Furnished" value={property.furnished} Icon={Sofa} />}
                {!isSale && property.available_from && <Row label="Available from" value={shortDate(property.available_from)} Icon={Calendar} />}
                {!isSale && property.let_fee && <Row label="Fees" value={property.let_fee} />}
                {property.reference && <Row label="Reference" value={property.reference} />}
                {property.created_at && <Row label="Listed on" value={shortDate(property.created_at)} />}
              </dl>
            </div>

            <AskProperty propertyId={property.id} listingType={property.listing_type} tenure={property.tenure ?? null} />
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <h3 className="px-6 pt-5 text-sm font-semibold uppercase tracking-wide text-slate-500">Location</h3>
              <p className="px-6 pb-3 text-sm text-slate-600">{fullAddress}</p>
              <div className="relative h-80 border-t border-slate-200">
                <MapView properties={mapProps} minimal />
              </div>
            </div>
            {isSale && <Suspense fallback={null}><NextSteps postcode={property.postcode} lat={property.latitude ?? null} lng={property.longitude ?? null} /></Suspense>}
              </>) },
              { id: 'price', label: 'Price & value', content: (<>
            <PriceHistory history={history || []} listingType={property.listing_type} price={property.price} achieved={property.achieved_price ?? null} achievedOn={property.achieved_on ?? null} ratio={ratio} />
            {property.listing_type === 'rent' && property.price && property.town && <RentVsArea rent={Number(property.price)} beds={property.bedrooms} town={property.town} comps={comps} />}

                <PriceInsights p={property} ins={insights} />
                <Suspense fallback={null}><SoldHistory address={{ address_line_1: property.address_line_1, address_line_2: property.address_line_2 }} postcode={property.postcode} /></Suspense>
                <Suspense fallback={null}><SoldNearby postcode={property.postcode} /></Suspense>
                {property.market !== 'commercial' && <Suspense fallback={null}><StreetLink address={property.address_line_1} postcode={property.postcode} /></Suspense>}
                <Suspense fallback={null}><AreaPriceBox town={property.town} /></Suspense>
                {isSale && property.price && <OfferPlanner asking={property.price} median={insights?.median ?? null} defaultRate={defaultRate} />}
              </>) },
              { id: 'costs', label: isSale ? 'Costs & mortgage' : 'Costs', twoCol: true, content: (<>
                {isSale && property.price && <div className="xl:col-span-2 empty:hidden"><MortgageCheck propertyId={property.id} propertyPrice={property.price} propertyTitle={property.title || undefined} postcode={property.postcode || undefined} where={[property.town, property.postcode].filter(Boolean).join(', ') || undefined} boeRates={mortgageData!.boeRates} lenderCriteria={mortgageData!.lenderCriteria} /></div>}
                {isSale && property.price && <div className="empty:hidden"><CostToBuy price={property.price} defaultRate={defaultRate} /></div>}
                {isSale && property.price && <div className="empty:hidden"><Suspense fallback={null}><RentalYield price={Number(property.price)} postcode={property.postcode} latitude={property.latitude ?? null} longitude={property.longitude ?? null} bedrooms={property.bedrooms ?? null} propertyType={property.property_type ?? null} /></Suspense></div>}
                <div className="xl:col-span-2 empty:hidden"><CouncilTaxBox postcode={property.postcode} band={property.council_tax_band} /></div>
              </>) },
              { id: 'area', label: 'Area & schools', content: (<>
                <TravelTimes lat={property.latitude ?? null} lng={property.longitude ?? null} name={property.title || property.address_line_1 || 'this property'} />
                <NearbyPlaces lat={property.latitude} lng={property.longitude} postcode={property.postcode} />
                <Suspense fallback={null}><AreaChecks lat={property.latitude} lng={property.longitude} postcode={property.postcode} /></Suspense>
                <Suspense fallback={null}><NearbyUniversities lat={property.latitude ?? null} lng={property.longitude ?? null} /></Suspense>
                <BroadbandBox postcode={property.postcode} />
                {searchParams?.relocating === '1'
                  ? <Suspense fallback={null}><NearbyJobs town={property.town} postcode={property.postcode} /></Suspense>
                  : <RelocatingLink place={property.town || ''} href={`/properties/${property.id}?relocating=1`} />}
              </>) },
            ]} />
          </div>

          <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            {property.negotiator?.is_public && (
              <Link href={`/agents/${property.negotiator.slug}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-teal-400">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {property.negotiator.photo_url ? <img src={property.negotiator.photo_url} alt="" className="h-14 w-14 rounded-full object-cover" /> : <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-lg font-bold text-slate-400">{property.negotiator.full_name.slice(0, 1)}</div>}
                <span className="min-w-0 text-sm">
                  <span className="block text-xs text-slate-500">Your contact</span>
                  <span className="block truncate font-semibold text-slate-900">{property.negotiator.full_name}</span>
                  <span className="block truncate text-xs text-slate-500">{property.negotiator.job_title || agent?.name}</span>
                </span>
              </Link>
            )}
            {agent?.id && <ChatButton agencyId={agent.id} agencyName={agent.name || 'the agent'} logo={(agent as any).logo_url ?? null} propertyId={property.id} variant="card" />}
            <EnquiryForm profileId={property.negotiator?.id ?? null} propertyId={property.id} agencyId={agent?.id ?? null} agentName={agent?.name || 'the agent'} agentPhone={agent?.phone ?? null} title={property.title || 'this property'} listingType={property.listing_type} tenure={property.tenure} />
            {isSale && ['available', 'under_offer'].includes(property.status) && agent?.accepts_online_offers !== false && <OfferForm propertyId={property.id} askingPrice={property.price ?? null} agentName={agent?.name || 'the agent'} />}
            <ResponseBadge agentId={agent?.id} />
            {branch?.name && <p className="px-1 text-xs text-slate-500">Marketed by {agent?.name}, {branch.name}</p>}
            <div className="flex flex-wrap gap-2">
              <AddToShortlist propertyId={property.id} />
              <Link href={`/report/${property.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-teal-400 hover:text-teal-700"><ReportIcon className="h-4 w-4" /> Buyer report</Link>
            </div>
          </div>
        </div>

        <PropertyStrip ids={(similar || []).map((s: any) => s.id)} title={property.town ? `Similar homes in ${property.town}` : outward ? `Similar homes in ${outward}` : 'Similar homes'} exclude={property.id} />
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'RealEstateListing',
            name: property.title || fullAddress,
            description: property.description || undefined,
            datePosted: property.created_at || undefined,
            image: images[0]?.url || undefined,
            offers: property.price ? { '@type': 'Offer', price: property.price, priceCurrency: 'GBP', availability: property.status === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut' } : undefined,
            about: {
              '@type': 'Residence',
              address: { '@type': 'PostalAddress', streetAddress: property.address_line_1 || undefined, addressLocality: property.town || undefined, postalCode: property.postcode || undefined, addressCountry: 'GB' },
              numberOfBedrooms: property.bedrooms ?? undefined,
              numberOfBathroomsTotal: property.bathrooms ?? undefined,
            },
          }).replace(/</g, '\\u003c'),
        }}
      />
      <PublicFooter />
      <div className="h-20 lg:hidden" />
      <MobileContactBar phone={agent?.phone ?? null} />
      <CompareBarWrapper />
    </div>
  );
}
