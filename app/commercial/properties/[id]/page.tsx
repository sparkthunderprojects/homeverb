export const runtime = 'edge';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { StatusBadge } from '@/components/property/status-badge';
import { PropertyGallery } from '@/components/property/property-gallery';
import { EnquiryForm } from '@/components/property/enquiry-form';
import { NearbyPlaces } from '@/components/property/nearby-places';
import { NearbyJobs } from '@/components/property/nearby-jobs';
import { BroadbandBox } from '@/components/property/broadband-box';
import { AreaChecks } from '@/components/property/area-checks';
import { ResponseBadge } from '@/components/property/response-badge';
import { AddToShortlist } from '@/components/shortlist/add-to-shortlist';
import { ListingTabs } from '@/components/property/listing-tabs';
import { ShareBar } from '@/components/property/share-bar';
import { MapView } from '@/components/property/map-view';
import { MobileContactBar } from '@/components/property/mobile-contact-bar';
import { TrackView } from '@/components/property/saved-provider';
import { SITE_URL } from '@/lib/site';
import { shortDate } from '@/lib/property-utils';
import { commercialHeadline, fmtPsf, grossYield, perSqft, sqftOf, useLabel } from '@/lib/commercial';
import { Check, MapPin } from 'lucide-react';

const SELECT = `*, property_images (id, url, caption, position), branches (id, name), agents:agency_id (id, name, phone, email), negotiator:negotiator_id (id, slug, full_name, job_title, photo_url, is_public)`;

async function load(id: string) {
  const supabase = createPublicClient();
  const { data } = await supabase.from('properties').select(SELECT).eq('id', id).maybeSingle();
  return data as any;
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const p = await load(params.id);
  if (!p) return { title: 'Property not found' };
  const where = [p.town, p.postcode].filter(Boolean).join(', ');
  const h = commercialHeadline(p);
  const title = `${useLabel(p.commercial_use)} ${p.listing_type === 'rent' ? 'to let' : 'for sale'}${where ? ` in ${where}` : ''} | ${h.main}`;
  const desc = (p.description || `${useLabel(p.commercial_use)} ${p.listing_type === 'rent' ? 'to let' : 'for sale'}. ${h.sub}`).slice(0, 160);
  const img = p.property_images?.slice().sort((a: any, b: any) => a.position - b.position)[0]?.url;
  return { title, description: desc, alternates: { canonical: `${SITE_URL}/commercial/properties/${p.id}` }, openGraph: { title, description: desc, images: img ? [img] : [] } };
}

const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2">
    <dt className="text-sm text-slate-600">{label}</dt>
    <dd className="text-right text-sm font-medium text-slate-900">{value}</dd>
  </div>
);
const Box = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-6">
    <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
    {children}
  </div>
);
const money = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`;
const ASK = <span className="font-normal text-slate-500">Ask the agent</span>;

export default async function CommercialListingPage({ params }: { params: { id: string } }) {
  const property = await load(params.id);
  if (!property) notFound();
  if (property.market !== 'commercial') redirect(`/properties/${property.id}`);

  const rent = property.listing_type === 'rent';
  const images = (property.property_images || []).sort((a: any, b: any) => a.position - b.position);
  const features: string[] = Array.isArray(property.features) ? property.features : [];
  const agent = Array.isArray(property.agents) ? property.agents[0] : property.agents;
  const branch = Array.isArray(property.branches) ? property.branches[0] : property.branches;
  const fullAddress = [property.address_line_1, property.address_line_2, property.town, property.county, property.postcode].filter(Boolean).join(', ');
  const sqft = sqftOf(property);
  const sqm = sqft ? Math.round(sqft / 10.7639) : null;
  const psf = perSqft(property);
  const { main, sub } = commercialHeadline(property);
  const yieldPct = !rent ? grossYield(property.price, property.income_pa) : null;
  const scMonthly = property.service_charge_pa ? property.service_charge_pa / 12 : null;
  const scPsf = property.service_charge_pa && sqft ? property.service_charge_pa / sqft : null;
  const vat = property.vat_applicable === true ? 'Applicable' : property.vat_applicable === false ? 'Not applicable' : null;

  const mapProps = [{
    id: property.id, title: property.title, price: property.price, display_price: property.price ? `£${Number(property.price).toLocaleString('en-GB')}${property.listing_type === 'rent' ? ' pa' : ''}` : null,
    listing_type: property.listing_type, status: property.status, property_type: property.property_type,
    bedrooms: null, bathrooms: null, town: property.town, postcode: property.postcode,
    address_line_1: property.address_line_1, latitude: property.latitude ?? null, longitude: property.longitude ?? null, images,
  }];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title || fullAddress,
    description: property.description || undefined,
    datePosted: property.created_at || undefined,
    url: `${SITE_URL}/commercial/properties/${property.id}`,
    image: images.slice(0, 5).map((i: any) => i.url),
    offers: property.price ? { '@type': 'Offer', price: property.price, priceCurrency: 'GBP' } : undefined,
    about: { '@type': 'Place', address: { '@type': 'PostalAddress', streetAddress: property.address_line_1 || undefined, addressLocality: property.town || undefined, postalCode: property.postcode || undefined, addressCountry: 'GB' } },
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav wide />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <TrackView id={property.id} />
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4 flex min-w-0 items-center gap-2 text-sm text-slate-500 print:hidden">
          <Link href={`/commercial/properties?listing_type=${property.listing_type}`} className="shrink-0 hover:text-slate-900">← Back to results</Link>
          <span>/</span>
          <span className="truncate text-slate-700">{property.title || useLabel(property.commercial_use)}</span>
        </div>

        <PropertyGallery images={images} title={property.title || 'Commercial property'} />

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <StatusBadge status={property.status} />
                <span className="rounded-md bg-teal-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">{rent ? 'To let' : 'For sale'}</span>
                <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-800">{useLabel(property.commercial_use)}{property.use_class ? ` · ${property.use_class}` : ''}</span>
              </div>
              {property.price_qualifier && <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{property.price_qualifier}</p>}
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">{main}</h1>
                {sub && <p className="text-lg text-slate-600">{sub}</p>}
              </div>
              <h2 className="mt-1 text-lg text-slate-700">{property.title || 'Commercial property'}</h2>
              <div className="mt-2 flex items-start gap-1.5 text-sm text-slate-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><span>{fullAddress}</span></div>
              <div className="mt-4"><ShareBar id={property.id} title={property.title || 'Commercial property on Homeverb'} /></div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-5">
              {[
                sqft != null ? [sqft.toLocaleString('en-GB'), `sq ft${sqm ? ` (${sqm.toLocaleString('en-GB')} sq m)` : ''}`] : null,
                [useLabel(property.commercial_use), 'Use'],
                property.epc_rating ? [property.epc_rating, 'EPC'] : null,
                property.parking_spaces != null ? [String(property.parking_spaces), 'Parking spaces'] : null,
                property.tenure ? [property.tenure, 'Tenure'] : rent && property.available_from ? [shortDate(property.available_from), 'Available from'] : null,
              ].filter(Boolean).map((f: any) => (
                <div key={f[1]} className="flex flex-col items-center text-center"><span className="text-lg font-semibold capitalize text-slate-900">{f[0]}</span><span className="text-xs text-slate-500">{f[1]}</span></div>
              ))}
            </div>

            <ListingTabs tabs={[
              { id: 'overview', label: 'Overview', content: (<>
                {property.description && <Box title="Description"><p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{property.description}</p></Box>}
                {features.length > 0 && (
                  <Box title="Key features">
                    <ul className="grid gap-2 sm:grid-cols-2">{features.map((f, i) => <li key={i} className="flex items-start gap-2 text-sm text-slate-700"><Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />{f}</li>)}</ul>
                  </Box>
                )}
                <Box title="Space and use">
                  <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                    {sqft != null && <Row label="Size" value={`${sqft.toLocaleString('en-GB')} sq ft${sqm ? ` (${sqm.toLocaleString('en-GB')} sq m)` : ''}`} />}
                    <Row label="Use" value={useLabel(property.commercial_use)} />
                    {property.use_class && <Row label="Use class" value={property.use_class} />}
                    {property.parking_spaces != null && <Row label="Parking spaces" value={property.parking_spaces} />}
                    {property.epc_rating && <Row label="EPC rating" value={property.epc_rating} />}
                    {property.reference && <Row label="Reference" value={property.reference} />}
                    {property.created_at && <Row label="Listed on" value={shortDate(property.created_at)} />}
                  </dl>
                </Box>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <h3 className="px-6 pt-5 text-sm font-semibold uppercase tracking-wide text-slate-500">Location</h3>
                  <p className="px-6 pb-3 text-sm text-slate-600">{fullAddress}</p>
                  <div className="relative h-80 border-t border-slate-200"><MapView properties={mapProps as any} minimal /></div>
                </div>
              </>) },
              { id: 'terms', label: 'Terms & costs', twoCol: true, content: (<>
                <Box title={rent ? 'Rent and terms' : 'Price and terms'}>
                  <dl className="space-y-3">
                    {rent ? (<>
                      <Row label="Rent" value={property.price ? `${money(property.price)} a year` : 'On application'} />
                      {property.price && <Row label="Per month" value={money(property.price / 12)} />}
                      {psf && <Row label="Rent per sq ft" value={`${fmtPsf(psf)} a year`} />}
                      <Row label="Lease terms" value={property.lease_terms || ASK} />
                      {property.available_from && <Row label="Available from" value={shortDate(property.available_from)} />}
                    </>) : (<>
                      <Row label="Price" value={property.price ? (property.display_price || money(property.price)) : 'On application'} />
                      {psf && <Row label="Price per sq ft" value={fmtPsf(psf)} />}
                      <Row label="Tenure" value={<span className="capitalize">{property.tenure || 'Ask the agent'}</span>} />
                      {property.tenure === 'leasehold' && property.lease_years != null && <Row label="Lease remaining" value={`${property.lease_years} years`} />}
                    </>)}
                    <Row label="Service charge" value={property.service_charge_pa ? `${money(property.service_charge_pa)} a year${scPsf ? ` (${fmtPsf(Number(scPsf.toFixed(2)))} per sq ft)` : ''}` : ASK} />
                    <Row label="Rateable value" value={property.rateable_value ? money(property.rateable_value) : ASK} />
                    <Row label="VAT" value={vat || ASK} />
                  </dl>
                </Box>
                <Box title={rent ? 'What it costs to occupy' : 'Buying costs'}>
                  {rent ? (
                    <>
                      <dl className="space-y-3">
                        <Row label="Rent a month" value={property.price ? money(property.price / 12) : ASK} />
                        <Row label="Service charge a month" value={scMonthly ? money(scMonthly) : ASK} />
                        {property.price && scMonthly && <Row label="Rent and service charge" value={<span className="font-semibold">{money(property.price / 12 + scMonthly)} a month</span>} />}
                      </dl>
                      <p className="mt-4 text-xs leading-relaxed text-slate-500">
                        Business rates, VAT, insurance and utilities are extra where they apply. Ask the agent for the full breakdown before you decide.
                        {' '}<a href="https://www.gov.uk/find-business-rates" target="_blank" rel="noopener noreferrer" className="font-medium text-teal-700 hover:underline">Find a rateable value on GOV.UK</a>.
                      </p>
                    </>
                  ) : (
                    <>
                      {yieldPct != null && (
                        <dl className="mb-4 space-y-3">
                          <Row label="Income" value={`${money(property.income_pa)} a year`} />
                          <Row label="Gross yield" value={<span className="font-semibold">{yieldPct}%</span>} />
                        </dl>
                      )}
                      {property.tenancy_summary && <p className="mb-3 whitespace-pre-line text-sm text-slate-700">{property.tenancy_summary}</p>}
                      <p className="text-xs leading-relaxed text-slate-500">
                        {yieldPct != null ? 'Gross yield is the annual income divided by the asking price, before purchase costs, rates, insurance and any void periods. ' : ''}
                        Stamp duty land tax, legal fees and VAT depend on the deal. See the <a href="https://www.gov.uk/stamp-duty-land-tax" target="_blank" rel="noopener noreferrer" className="font-medium text-teal-700 hover:underline">stamp duty guidance on GOV.UK</a> and ask the agent about VAT.
                      </p>
                    </>
                  )}
                </Box>
              </>) },
              { id: 'area', label: 'Area & transport', content: (<>
                <NearbyPlaces lat={property.latitude} lng={property.longitude} postcode={property.postcode} />
                <Suspense fallback={null}><AreaChecks lat={property.latitude} lng={property.longitude} postcode={property.postcode} /></Suspense>
                <BroadbandBox postcode={property.postcode} />
                <Suspense fallback={null}><NearbyJobs town={property.town} postcode={property.postcode} /></Suspense>
              </>) },
            ]} />
          </div>

          <div className="space-y-4 lg:sticky lg:top-20 lg:self-start" id="enquire">
            {property.negotiator?.is_public && (
              <Link href={`/agents/${property.negotiator.slug}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-teal-400">
                <span className="min-w-0 text-sm"><span className="block text-xs text-slate-500">Your contact</span><span className="block truncate font-semibold text-slate-900">{property.negotiator.full_name}</span><span className="block truncate text-xs text-slate-500">{property.negotiator.job_title || agent?.name}</span></span>
              </Link>
            )}
            <EnquiryForm profileId={property.negotiator?.id ?? null} propertyId={property.id} agencyId={agent?.id ?? null} agentName={agent?.name || 'the agent'} agentPhone={agent?.phone ?? null} title={property.title || 'this property'} listingType={property.listing_type} tenure={property.tenure ?? null} commercial />
            <ResponseBadge agentId={agent?.id} />
            {branch?.name && <p className="px-1 text-xs text-slate-500">Marketed by {agent?.name}, {branch.name}</p>}
            <div className="flex flex-wrap gap-2"><AddToShortlist propertyId={property.id} /></div>
          </div>
        </div>
      </div>
      <div className="h-20 lg:hidden" />
      <MobileContactBar phone={agent?.phone ?? null} />
    </div>
  );
}
