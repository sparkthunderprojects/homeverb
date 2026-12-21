'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Phone, Mail } from 'lucide-react';
import { SaveButton } from '@/components/property/saved-provider';
import { CardGallery, ListingBadges, ReducedFrom } from '@/components/property/listing-bits';
import { estimateMonthly, formatPrice, shortDate } from '@/lib/property-utils';
import { usePriceMode } from '@/components/property/price-mode';
import { ContactAgentButton } from '@/components/property/contact-agent-sheet';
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
  const fullLocation = [property.address_line_1, property.town, property.postcode].filter(Boolean).join(', ');
  const go = () => router.push(`/properties/${property.id}`);
  const mode = usePriceMode();
  const monthly = property.listing_type === 'sale' ? estimateMonthly(property.price) : null;

  return (
    <div
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`overflow-hidden rounded-xl border bg-white shadow-sm transition ${highlighted ? 'border-teal-600 ring-2 ring-teal-600/15' : 'border-slate-200'}`}
    >
      <CardGallery images={property.images || []} alt={property.title || 'Property'} className="h-44 w-full">
        <ListingBadges p={property} className="absolute left-3 top-3" />
      </CardGallery>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            {property.price_qualifier && <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{property.price_qualifier}</p>}
            <span className="text-lg font-bold text-slate-900">{mode === 'monthly' && monthly != null ? <>£{monthly.toLocaleString()}<span className="text-xs font-semibold text-slate-500"> /month</span></> : formatPrice(property)}</span>
            <ReducedFrom p={property} />
          </div>
          <SaveButton id={property.id} className="shrink-0 text-slate-400 transition hover:text-red-500" />
        </div>
        {monthly != null && <p className="text-[11px] font-medium text-teal-700">est. £{monthly.toLocaleString()}/mo</p>}
        <p className="mt-0.5 text-xs font-medium text-slate-500">
          {[
            property.bedrooms != null ? `${property.bedrooms} bed${property.bedrooms === 1 ? '' : 's'}` : null,
            property.bathrooms != null ? `${property.bathrooms} bath${property.bathrooms === 1 ? '' : 's'}` : null,
            property.property_type ? property.property_type : null,
          ].filter(Boolean).join(' • ')}
        </p>
        <button type="button" onClick={go} className="mt-1 block text-left">
          <p className="line-clamp-1 text-sm font-semibold text-slate-800 hover:text-teal-700">{fullLocation || property.title || 'Untitled property'}</p>
        </button>
        {property.created_at && <p className="mt-1 text-[11px] text-slate-400">Listed on {shortDate(property.created_at)}</p>}
        <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
          <span className="line-clamp-1 text-xs font-semibold text-slate-500">{property.agency_name || ''}</span>
          <div className="flex items-center gap-1.5">
            <CompareButton property={property} />
            {property.agency_phone && (
              <a href={`tel:${property.agency_phone}`} className="flex h-7 items-center gap-1 rounded border border-slate-200 px-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50">
                <Phone className="h-3 w-3" /> Call
              </a>
            )}
            <ContactAgentButton property={property} className="flex h-7 items-center gap-1 rounded border border-slate-200 px-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50">
              <Mail className="h-3 w-3" /> Email
            </ContactAgentButton>
          </div>
        </div>
      </div>
    </div>
  );
}
