export const runtime = 'edge';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { StatusBadge } from '@/components/property/status-badge';
import { notFound } from 'next/navigation';
import {
  Bed,
  Bath,
  Maximize,
  MapPin,
  Building2,
  Sofa,
  Calendar,
  Gauge,
  Landmark,
} from 'lucide-react';
import { CompareBarWrapper } from '@/components/property/compare-bar-wrapper';

export default async function PropertyDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = await createSupabaseServerClient();

  const { data: property, error } = await supabase
    .from('properties')
    .select(`
      *,
      property_images (id, url, caption, position),
      branches (id, name),
      agents:agency_id (id, name, phone, email)
    `)
    .eq('id', params.id)
    .maybeSingle();

  if (!property || error) notFound();

  const images = (property.property_images || []).sort(
    (a: { position: number }, b: { position: number }) => a.position - b.position,
  );

  const features: string[] = Array.isArray(property.features)
    ? property.features
    : [];

  const formatPrice = () => {
    if (property.display_price) return property.display_price;
    if (property.price) {
      const suffix = property.listing_type === 'rent' ? ' pcm' : '';
      return `£${property.price.toLocaleString()}${suffix}`;
    }
    return 'Price on application';
  };

  const fullAddress = [
    property.address_line_1,
    property.address_line_2,
    property.town,
    property.county,
    property.postcode,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-4 flex items-center gap-2 text-sm text-slate-500">
          <a href="/properties" className="hover:text-slate-900">Properties</a>
          <span>/</span>
          <span className="truncate text-slate-700">{property.title || 'Property'}</span>
        </div>

        {/* Image gallery */}
      {images.length > 0 && (
        <div className="mb-6 overflow-hidden rounded-xl">
          <div className="aspect-[16/9] bg-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[0].url}
              alt={property.title || 'Property'}
              className="h-full w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-6">
              {images.slice(1, 12).map((img: { id: string; url: string; caption: string | null }) => (
                <div key={img.id} className="aspect-square overflow-hidden rounded-lg bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.caption || 'Property photo'}
                    className="h-full w-full object-cover transition hover:opacity-80"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

        {/* Main content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: details */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <div className="mb-2 flex items-center gap-3">
              <StatusBadge status={property.status} />
              <span className="text-sm font-medium text-slate-500">
                {property.listing_type === 'rent' ? 'To Rent' : 'For Sale'}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {formatPrice()}
            </h1>
            <h2 className="mt-1 text-lg text-slate-700">
              {property.title || 'Untitled Property'}
            </h2>
            <div className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>{fullAddress}</span>
            </div>
          </div>

          {/* Key facts */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
            {property.bedrooms != null && (
              <div className="flex flex-col items-center text-center">
                <Bed className="mb-1 h-5 w-5 text-slate-400" />
                <span className="text-lg font-semibold text-slate-900">{property.bedrooms}</span>
                <span className="text-xs text-slate-500">Bedrooms</span>
              </div>
            )}
            {property.bathrooms != null && (
              <div className="flex flex-col items-center text-center">
                <Bath className="mb-1 h-5 w-5 text-slate-400" />
                <span className="text-lg font-semibold text-slate-900">{property.bathrooms}</span>
                <span className="text-xs text-slate-500">Bathrooms</span>
              </div>
            )}
            {property.floor_area_sqm != null && (
              <div className="flex flex-col items-center text-center">
                <Maximize className="mb-1 h-5 w-5 text-slate-400" />
                <span className="text-lg font-semibold text-slate-900">{property.floor_area_sqm}</span>
                <span className="text-xs text-slate-500">sqm</span>
              </div>
            )}
            {property.property_type && (
              <div className="flex flex-col items-center text-center">
                <Building2 className="mb-1 h-5 w-5 text-slate-400" />
                <span className="text-sm font-semibold capitalize text-slate-900">{property.property_type}</span>
                <span className="text-xs text-slate-500">Type</span>
              </div>
            )}
          </div>

          {/* Description */}
          {property.description && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Description
              </h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {property.description}
              </p>
            </div>
          )}

          {/* Features */}
          {features.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Features
              </h3>
              <div className="flex flex-wrap gap-2">
                {features.map((feature, i) => (
                  <span
                    key={i}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700"
                  >
                    {feature}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Property details */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Property Details
            </h3>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {property.tenure && (
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="flex items-center gap-2 text-sm text-slate-600">
                    <Landmark className="h-4 w-4 text-slate-400" /> Tenure
                  </dt>
                  <dd className="text-sm font-medium capitalize text-slate-900">{property.tenure}</dd>
                </div>
              )}
              {property.epc_rating && (
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="flex items-center gap-2 text-sm text-slate-600">
                    <Gauge className="h-4 w-4 text-slate-400" /> EPC Rating
                  </dt>
                  <dd className="text-sm font-medium text-slate-900">{property.epc_rating}</dd>
                </div>
              )}
              {property.council_tax_band && (
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="flex items-center gap-2 text-sm text-slate-600">
                    <Landmark className="h-4 w-4 text-slate-400" /> Council Tax
                  </dt>
                  <dd className="text-sm font-medium text-slate-900">Band {property.council_tax_band}</dd>
                </div>
              )}
              {property.reception_rooms != null && (
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-sm text-slate-600">Reception rooms</dt>
                  <dd className="text-sm font-medium text-slate-900">{property.reception_rooms}</dd>
                </div>
              )}
              {property.plot_size_sqm != null && (
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-sm text-slate-600">Plot size</dt>
                  <dd className="text-sm font-medium text-slate-900">{property.plot_size_sqm} sqm</dd>
                </div>
              )}
              {property.listing_type === 'rent' && property.furnished && (
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="flex items-center gap-2 text-sm text-slate-600">
                    <Sofa className="h-4 w-4 text-slate-400" /> Furnished
                  </dt>
                  <dd className="text-sm font-medium capitalize text-slate-900">{property.furnished}</dd>
                </div>
              )}
              {property.listing_type === 'rent' && property.available_from && (
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="flex items-center gap-2 text-sm text-slate-600">
                    <Calendar className="h-4 w-4 text-slate-400" /> Available from
                  </dt>
                  <dd className="text-sm font-medium text-slate-900">
                    {new Date(property.available_from).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </dd>
                </div>
              )}
              {property.reference && (
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-sm text-slate-600">Reference</dt>
                  <dd className="text-sm font-medium text-slate-900">{property.reference}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Right: agent contact */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Marketed by
            </h3>
            <div className="space-y-2">
              <p className="text-lg font-semibold text-slate-900">{(property.agents as { id: string; name: string; phone: string | null; email: string | null }[])?.[0]?.name || 'Agent'}</p>
              {(property.branches as { id: string; name: string }[])?.[0]?.name && (
                <p className="text-sm text-slate-600">{(property.branches as { id: string; name: string }[])[0].name}</p>
              )}
              {(property.agents as { id: string; name: string; phone: string | null; email: string | null }[])?.[0]?.phone && (
                <a
                  href={`tel:${(property.agents as { id: string; name: string; phone: string | null; email: string | null }[])[0].phone}`}
                  className="block text-sm font-medium text-slate-900 hover:underline"
                >
                  {(property.agents as { id: string; name: string; phone: string | null; email: string | null }[])[0].phone}
                </a>
              )}
              {(property.agents as { id: string; name: string; phone: string | null; email: string | null }[])?.[0]?.email && (
                <a
                  href={`mailto:${(property.agents as { id: string; name: string; phone: string | null; email: string | null }[])[0].email}`}
                  className="block text-sm font-medium text-slate-900 hover:underline"
                >
                  {(property.agents as { id: string; name: string; phone: string | null; email: string | null }[])[0].email}
                </a>
              )}
            </div>
            <button className="mt-4 w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-700">
              Enquire about this property
            </button>
          </div>
        </div>
      </div>
      </div>

      <CompareBarWrapper />
    </div>
  );
}
