'use client';

import { useRouter } from 'next/navigation';
import { StatusBadge } from '@/components/property/status-badge';
import { Bed, Bath, Maximize, MapPin, Building2, Calendar, Camera, Phone, Mail, Heart } from 'lucide-react';
import { CompareButton } from '@/components/property/compare-button';

export type PropertyCardData = {
  id: string;
  listing_type: string;
  status: string;
  price: number | null;
  display_price: string | null;
  title: string | null;
  description: string | null;
  address_line_1: string | null;
  town: string | null;
  postcode: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  floor_area_sqm: number | null;
  property_type: string | null;
  latitude?: number | null;
  longitude?: number | null;
  images: { url: string; position: number }[];
  agency_name?: string | null;
  branch_name?: string | null;
  created_at?: string | null;
};

export function PropertyCard({ property }: { property: PropertyCardData }) {
  const router = useRouter();
  const sortedImages = property.images?.slice().sort((a, b) => a.position - b.position) || [];
  const primaryImage = sortedImages[0]?.url || null;
  const imageCount = sortedImages.length;

  const formatPrice = () => {
    if (property.display_price) return property.display_price;
    if (property.price) {
      const suffix = property.listing_type === 'rent' ? ' pcm' : '';
      return `£${property.price.toLocaleString()}${suffix}`;
    }
    return 'Price on application';
  };

  const isInactive =
    property.status === 'sold' ||
    property.status === 'let' ||
    property.status === 'withdrawn';

  const fullLocation = [
    property.address_line_1,
    property.town,
    property.postcode,
  ].filter(Boolean).join(', ');

  const navigateToProperty = () => {
    router.push(`/properties/${property.id}`);
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md sm:flex-row">
      {/* Image section - clickable */}
      <button
        type="button"
        onClick={navigateToProperty}
        className="relative aspect-[4/3] shrink-0 cursor-pointer overflow-hidden bg-slate-100 text-left sm:aspect-auto sm:w-72 sm:min-w-[18rem]"
        aria-label={`View ${property.title || 'property'}`}
      >
        {primaryImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={primaryImage}
            alt={property.title || 'Property'}
            className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
              isInactive ? 'grayscale' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <Maximize className="h-10 w-10" />
          </div>
        )}

        {/* Photo count overlay */}
        {imageCount > 0 && (
          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-xs font-medium text-white backdrop-blur-sm">
            <Camera className="h-3 w-3" />
            {imageCount}
          </div>
        )}

        {/* Status badge */}
        <div className="absolute left-3 top-3">
          <StatusBadge status={property.status} />
        </div>

        {/* Price banner */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5">
          <span className="text-lg font-bold text-white">{formatPrice()}</span>
          {property.listing_type === 'rent' && (
            <span className="ml-1.5 text-xs font-medium text-white/80">pcm</span>
          )}
        </div>
      </button>

      {/* Info section */}
      <div className="flex flex-1 flex-col p-4">
        {/* Title and location - clickable */}
        <button
          type="button"
          onClick={navigateToProperty}
          className="mb-2 cursor-pointer text-left"
          aria-label={`View ${property.title || 'property'}`}
        >
          <h3 className="line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-teal-700">
            {property.title || 'Untitled Property'}
          </h3>
          <div className="mt-1 flex items-start gap-1 text-sm text-slate-500">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="line-clamp-1">{fullLocation || 'Location not specified'}</span>
          </div>
        </button>

        {/* Key facts */}
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
          {property.bedrooms != null && (
            <span className="flex items-center gap-1">
              <Bed className="h-4 w-4 text-slate-400" />
              {property.bedrooms} bed
            </span>
          )}
          {property.bathrooms != null && (
            <span className="flex items-center gap-1">
              <Bath className="h-4 w-4 text-slate-400" />
              {property.bathrooms} bath
            </span>
          )}
          {property.property_type && (
            <span className="capitalize">{property.property_type}</span>
          )}
          {property.floor_area_sqm != null && (
            <span className="flex items-center gap-1">
              <Maximize className="h-4 w-4 text-slate-400" />
              {property.floor_area_sqm} sqm
            </span>
          )}
        </div>

        {/* Description */}
        {property.description && (
          <p className="mb-3 line-clamp-2 text-sm leading-relaxed text-slate-500">
            {property.description}
          </p>
        )}

        {/* Footer */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {property.agency_name && (
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="line-clamp-1 font-medium text-slate-600">{property.agency_name}</span>
              </div>
            )}
            {property.created_at && (
              <div className="hidden items-center gap-1 text-xs text-slate-400 sm:flex">
                <Calendar className="h-3 w-3 shrink-0" />
                {new Date(property.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
              </div>
            )}
          </div>

          {/* Action buttons - shrink-0 prevents CSS squeezing */}
          <div className="flex shrink-0 items-center gap-1.5">
            <CompareButton property={property} />
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-teal-300 hover:text-teal-600"
              aria-label="Save property"
              title="Save property"
            >
              <Heart className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-teal-300 hover:text-teal-600"
              aria-label="Phone agent"
              title="Phone agent"
            >
              <Phone className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-teal-300 hover:text-teal-600"
              aria-label="Email agent"
              title="Email agent"
            >
              <Mail className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}