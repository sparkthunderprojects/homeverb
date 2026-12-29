export const runtime = 'edge';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { StatusBadge } from '@/components/property/status-badge';
import { CompareBarWrapper } from '@/components/property/compare-bar-wrapper';
import Link from 'next/link';
import { Bed, Bath, Maximize, MapPin, Building2, Scale, ArrowLeft, ExternalLink, Tag } from 'lucide-react';

interface CompareProperty {
  id: string;
  listing_type: string;
  status: string;
  price: number | null;
  display_price: string | null;
  title: string | null;
  description: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  town: string | null;
  county: string | null;
  postcode: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  floor_area_sqm: number | null;
  property_type: string | null;
  images: { url: string; position: number }[];
  agency_name: string | null;
}

// Fallback mock dataset matching app/properties/page.tsx
const MOCK_PROPERTIES: Record<string, CompareProperty> = {
  '1': {
    id: '1',
    listing_type: 'sale',
    status: 'Highlight',
    price: 180000,
    display_price: '£180,000',
    title: '3 bed semi-detached house',
    description: 'Well presented and extended two bedroom, garden fronted mid terraced. Situated in a popular residential location in Bolton, and...',
    address_line_1: 'Morris Green Lane',
    address_line_2: null,
    town: 'Bolton',
    county: 'Greater Manchester',
    postcode: 'BL3',
    bedrooms: 2,
    bathrooms: 1,
    floor_area_sqm: 104,
    property_type: 'semi-detached',
    images: [{ url: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7', position: 0 }],
    agency_name: 'Homeverb Estates',
  },
  '2': {
    id: '2',
    listing_type: 'sale',
    status: 'Highlight',
    price: 265000,
    display_price: '£265,000',
    title: '3 bed semi-detached family home',
    description: 'Take a look at this modernised semi detached family home on the ever popular crompton way! Leasehold...',
    address_line_1: 'Crompton Way',
    address_line_2: 'Tonge Fold',
    town: 'Bolton',
    county: 'Greater Manchester',
    postcode: 'BL2',
    bedrooms: 3,
    bathrooms: 1,
    floor_area_sqm: 88,
    property_type: 'semi-detached',
    images: [{ url: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be', position: 0 }],
    agency_name: 'Homeverb Estates',
  },
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const supabase = createPublicClient();
  const { ids } = await searchParams;
  const rawIds = ids || '';
  const requestedIds = rawIds
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  let properties: CompareProperty[] = [];

  if (requestedIds.length >= 2) {
    const { data } = await supabase
      .from('properties')
      .select(`
        id,
        listing_type,
        status,
        price,
        display_price,
        title,
        description,
        address_line_1,
        address_line_2,
        town,
        county,
        postcode,
        bedrooms,
        bathrooms,
        floor_area_sqm,
        property_type
      `)
      .in('id', requestedIds);

    if (data && data.length > 0) {
      const map = new Map(data.map((p) => [p.id, p]));
      properties = requestedIds
        .map((id) => map.get(id))
        .filter((p): p is NonNullable<typeof p> => !!p)
        .map((p) => ({
          id: p.id,
          listing_type: p.listing_type,
          status: p.status,
          price: p.price,
          display_price: p.display_price,
          title: p.title,
          description: p.description,
          address_line_1: p.address_line_1,
          address_line_2: p.address_line_2,
          town: p.town,
          county: p.county,
          postcode: p.postcode,
          bedrooms: p.bedrooms,
          bathrooms: p.bathrooms,
          floor_area_sqm: p.floor_area_sqm,
          property_type: p.property_type,
          images: [],
          agency_name: null,
        }));
    } else {
      // Fallback: load matching items from local mock properties
      properties = requestedIds
        .map((id) => MOCK_PROPERTIES[id])
        .filter(Boolean);
    }
  }

  // Compute highlight values
  const validPrices = properties
    .map((p) => p.price)
    .filter((p): p is number => p != null);
  const lowestPrice = validPrices.length > 0 ? Math.min(...validPrices) : null;

  const validBedrooms = properties
    .map((p) => p.bedrooms)
    .filter((p): p is number => p != null);
  const mostBedrooms = validBedrooms.length > 0 ? Math.max(...validBedrooms) : null;

  const validBathrooms = properties
    .map((p) => p.bathrooms)
    .filter((p): p is number => p != null);
  const mostBathrooms = validBathrooms.length > 0 ? Math.max(...validBathrooms) : null;

  const validAreas = properties
    .map((p) => p.floor_area_sqm)
    .filter((p): p is number => p != null);
  const largestArea = validAreas.length > 0 ? Math.max(...validAreas) : null;

  const formatPrice = (p: CompareProperty) => {
    if (p.display_price) return p.display_price;
    if (p.price) {
      const suffix = p.listing_type === 'rent' ? ' pcm' : '';
      return `£${p.price.toLocaleString()}${suffix}`;
    }
    return 'Price on application';
  };

  const fullAddress = (p: CompareProperty) =>
    [p.address_line_1, p.address_line_2, p.town, p.county, p.postcode]
      .filter(Boolean)
      .join(', ');

  const isLowestPrice = (p: CompareProperty) =>
    lowestPrice != null && p.price === lowestPrice;
  const isMostBedrooms = (p: CompareProperty) =>
    mostBedrooms != null && p.bedrooms === mostBedrooms;
  const isMostBathrooms = (p: CompareProperty) =>
    mostBathrooms != null && p.bathrooms === mostBathrooms;
  const isLargestArea = (p: CompareProperty) =>
    largestArea != null && p.floor_area_sqm === largestArea;

  // Empty state: fewer than 2 valid properties
  if (properties.length < 2) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PublicNav />
        <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
          <Scale className="mb-4 h-16 w-16 text-slate-300" />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Nothing to compare yet
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-600">
            {requestedIds.length === 0
              ? 'Select at least 2 properties to compare them side by side.'
              : 'Not enough valid properties were found for comparison. Some properties may have been removed.'}
          </p>
          <Link
            href="/properties"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse Properties
          </Link>
        </div>
        <PublicFooter />
        <CompareBarWrapper />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
              <Scale className="h-6 w-6 text-teal-600" />
              Compare Properties
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Comparing {properties.length} properties side by side
            </p>
          </div>
          <Link
            href="/properties"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Search
          </Link>
        </div>

        {/* Comparison grid */}
        <div className="overflow-x-auto pb-4">
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: `repeat(${properties.length}, minmax(260px, 1fr))` }}
          >
            {properties.map((property) => {
              const primaryImage = property.images[0]?.url || null;
              return (
                <div
                  key={property.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  {/* Image */}
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    {primaryImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={primaryImage}
                        alt={property.title || 'Property'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-400">
                        <Maximize className="h-10 w-10" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3">
                      <StatusBadge status={property.status} />
                    </div>
                    {isLowestPrice(property) && (
                      <div className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white">
                        <Tag className="h-3 w-3" />
                        Lowest Price
                      </div>
                    )}
                  </div>

                  {/* Price */}
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className={`text-xl font-bold ${isLowestPrice(property) ? 'text-emerald-600' : 'text-slate-900'}`}>
                      {formatPrice(property)}
                    </p>
                  </div>

                  {/* Title and address */}
                  <div className="border-b border-slate-100 px-4 py-3">
                    <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">
                      {property.title || 'Untitled Property'}
                    </h3>
                    <div className="mt-1.5 flex items-start gap-1 text-xs text-slate-500">
                      <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                      <span className="line-clamp-2">{fullAddress(property) || 'Location not specified'}</span>
                    </div>
                  </div>

                  {/* Spec rows */}
                  <div className="flex-1 divide-y divide-slate-100">
                    <SpecRow
                      icon={<Building2 className="h-4 w-4" />}
                      label="Listing Type"
                      value={property.listing_type === 'rent' ? 'To Rent' : 'For Sale'}
                    />
                    <SpecRow
                      icon={<Building2 className="h-4 w-4" />}
                      label="Property Type"
                      value={property.property_type ? property.property_type.charAt(0).toUpperCase() + property.property_type.slice(1) : '—'}
                    />
                    <SpecRow
                      icon={<Bed className="h-4 w-4" />}
                      label="Bedrooms"
                      value={property.bedrooms != null ? String(property.bedrooms) : '—'}
                      highlight={isMostBedrooms(property)}
                      highlightLabel="Most"
                    />
                    <SpecRow
                      icon={<Bath className="h-4 w-4" />}
                      label="Bathrooms"
                      value={property.bathrooms != null ? String(property.bathrooms) : '—'}
                      highlight={isMostBathrooms(property)}
                      highlightLabel="Most"
                    />
                    <SpecRow
                      icon={<Maximize className="h-4 w-4" />}
                      label="Floor Area"
                      value={property.floor_area_sqm != null ? `${property.floor_area_sqm} sqm` : '—'}
                      highlight={isLargestArea(property)}
                      highlightLabel="Largest"
                    />
                    <SpecRow
                      icon={<Tag className="h-4 w-4 text-slate-400" />}
                      label="Status"
                      value={property.status.replace(/_/g, ' ')}
                    />
                  </div>

                  {/* Agency */}
                  {property.agency_name && (
                    <div className="border-t border-slate-100 px-4 py-2.5">
                      <p className="text-xs text-slate-500">Marketed by</p>
                      <p className="text-sm font-medium text-slate-700">{property.agency_name}</p>
                    </div>
                  )}

                  {/* View listing button */}
                  <div className="border-t border-slate-100 p-4">
                    <Link
                      href={`/properties/${property.id}`}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
                    >
                      <ExternalLink className="h-4 w-4" />
                      View Full Listing
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-100 text-emerald-700">
              <Tag className="h-3 w-3" />
            </span>
            Highlighted = best value in this comparison
          </span>
        </div>
      </div>

      <PublicFooter />
      <CompareBarWrapper />
    </div>
  );
}

function SpecRow({
  icon,
  label,
  value,
  highlight = false,
  highlightLabel,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
  highlightLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5">
      <span className="flex items-center gap-1.5 text-xs text-slate-500">
        {icon}
        {label}
      </span>
      <span className="flex items-center gap-1.5">
        <span className={`text-sm font-medium capitalize ${highlight ? 'text-emerald-600' : 'text-slate-900'}`}>
          {value}
        </span>
        {highlight && highlightLabel && (
          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
            {highlightLabel}
          </span>
        )}
      </span>
    </div>
  );
}