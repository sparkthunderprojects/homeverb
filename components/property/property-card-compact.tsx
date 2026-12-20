'use client';

import { useRouter } from 'next/navigation';
import { Heart, Phone, Mail } from 'lucide-react';
import { CompareButton } from '@/components/property/compare-button';
import type { PropertyCardData } from '@/components/property/property-card';

export function PropertyCardCompact({
  property,
  highlighted,
  onHover,
}: {
  property: PropertyCardData;
  highlighted?: boolean;
  onHover?: (id: string | null) => void;
}) {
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

  const fullLocation = [property.address_line_1, property.town, property.postcode]
    .filter(Boolean)
    .join(', ');

  const tags: string[] = [];
  if ((property as unknown as { tenure?: string }).tenure) {
    tags.push((property as unknown as { tenure?: string }).tenure as string);
  }

  const navigateToProperty = () => router.push(`/properties/${property.id}`);

  return (
    <div
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`overflow-hidden rounded-xl border bg-white shadow-sm transition ${
        highlighted ? 'border-teal-600 ring-1 ring-teal-600/10' : 'border-slate-200'
      }`}
    >
      <button
        type="button"
        onClick={navigateToProperty}
        className="relative block h-44 w-full cursor-pointer overflow-hidden bg-slate-100 text-left"
        aria-label={`View ${property.title || 'property'}`}
      >
        {primaryImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={primaryImage}
            alt={property.title || 'Property'}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            No photo
          </div>
        )}

        <span className="absolute left-3 top-3 rounded-md bg-teal-700 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow">
          Highlight
        </span>

        {imageCount > 0 && (
          <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
            1/{imageCount}
          </span>
        )}
      </button>

      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <span className="text-lg font-bold text-slate-900">{formatPrice()}</span>
          <button
            type="button"
            className="shrink-0 text-slate-400 transition hover:text-red-500"
            aria-label="Save property"
          >
            <Heart className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-0.5 text-xs font-medium text-slate-500">
          {[
            property.bedrooms != null ? `${property.bedrooms} bed${property.bedrooms === 1 ? '' : 's'}` : null,
            property.bathrooms != null ? `${property.bathrooms} bath${property.bathrooms === 1 ? '' : 's'}` : null,
          ]
            .filter(Boolean)
            .join(' • ')}
        </p>

        <button type="button" onClick={navigateToProperty} className="mt-1 block text-left">
          <p className="line-clamp-1 text-sm font-semibold text-slate-800 hover:text-teal-700">
            {fullLocation || property.title || 'Untitled property'}
          </p>
        </button>

        {property.description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {property.description}
          </p>
        )}

        {property.created_at && (
          <p className="mt-1.5 text-[11px] text-slate-400">
            Listed on{' '}
            {new Date(property.created_at).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </p>
        )}

        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-slate-200 px-2 py-0.5 text-[10px] font-medium capitalize text-slate-600"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
          {property.agency_name ? (
            <span className="line-clamp-1 text-xs font-semibold text-slate-500">
              {property.agency_name}
            </span>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-1.5">
            <CompareButton property={property} />
            <button
              type="button"
              className="flex h-7 items-center gap-1 rounded border border-slate-200 px-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
            >
              <Phone className="h-3 w-3" /> Call
            </button>
            <button
              type="button"
              className="flex h-7 items-center gap-1 rounded border border-slate-200 px-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
            >
              <Mail className="h-3 w-3" /> Email
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}