'use client';

import { AgencyLogo } from '@/components/agents/agency-logo';
import { useRouter } from 'next/navigation';
import { Phone, Mail, Eye } from 'lucide-react';
import { SaveButton } from '@/components/property/saved-provider';
import { ResultGallery, ResultPrice, cardTone, ListingBadges, MediaIcons } from '@/components/property/listing-bits';
import { StatusBadge } from '@/components/property/status-badge';
import { estimateMonthly, shortDate } from '@/lib/property-utils';
import { ContactAgentButton } from '@/components/property/contact-agent-sheet';
import { CompareButton } from '@/components/property/compare-button';
import type { PropertyCardData } from '@/components/property/property-card';

export function PropertyCardCompact({
  property,
  highlighted,
  onHover,
  onQuickView,
}: {
  property: PropertyCardData;
  highlighted?: boolean;
  onHover?: (id: string | null) => void;
  onQuickView?: (id: string) => void;
}) {
  const router = useRouter();
  const fullLocation = [property.address_line_1, property.town, property.postcode].filter(Boolean).join(', ');
  const go = () => router.push(`/properties/${property.id}`);
  const monthly = property.listing_type === 'sale' ? estimateMonthly(property.price) : null;
  const isInactive = ['sold', 'let', 'withdrawn'].includes(property.status);
  const tone = cardTone(property);

  return (
    <div
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`overflow-hidden rounded-xl border bg-white shadow-sm transition ${highlighted ? 'border-teal-600 ring-2 ring-teal-600/15' : 'border-slate-200'}`}
    >
      <ResultGallery
        images={property.images || []}
        alt={property.title || 'Property'}
        grayscale={isInactive}
        className="h-56 w-full"
        thumbCls="w-[72px]"
        badges={<ListingBadges p={property} className="min-w-0" />}
        topRight={<StatusBadge status={property.status} />}
        bar={<ResultPrice p={property} small />}
        barCls={tone.bar}
        tag={null}
        tagCls={tone.tagBg}
        onMore={onQuickView ? () => onQuickView(property.id) : undefined}
      />
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-700">
              {[
                property.bedrooms != null ? `${property.bedrooms} bed${property.bedrooms === 1 ? '' : 's'}` : null,
                property.bathrooms != null ? `${property.bathrooms} bath${property.bathrooms === 1 ? '' : 's'}` : null,
                property.property_type ? property.property_type : null,
              ].filter(Boolean).join(' • ')}
            </p>
            <button type="button" onClick={go} className="mt-0.5 block text-left">
              <p className="line-clamp-1 text-sm font-semibold text-slate-800 hover:text-teal-700">{fullLocation || property.title || 'Untitled property'}</p>
            </button>
          </div>
          <SaveButton id={property.id} className="shrink-0 text-slate-400 transition hover:text-red-500" />
        </div>
        {monthly != null && <p className="mt-1 text-[11px] font-medium text-teal-700">est. £{monthly.toLocaleString()}/mo</p>}
        <div className="mt-1.5 min-h-[18px]"><MediaIcons p={property} /></div>
        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500">
          {property.agency_name && <AgencyLogo name={property.agency_name} logo={property.agency_logo} size={28} />}
          <p className="min-w-0">
            {property.created_at && <>Listed on {shortDate(property.created_at)}</>}
            {property.agency_name && <> by <span className="font-semibold text-slate-600">{property.agency_name}</span></>}
          </p>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
          <CompareButton property={property} />
          {property.agency_phone && (
            <a href={`tel:${property.agency_phone}`} className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50">
              <Phone className="h-3 w-3" /> Call
            </a>
          )}
          <ContactAgentButton property={property} className="flex h-8 items-center gap-1 rounded-lg bg-[#124E50] px-2 text-[11px] font-bold text-white hover:opacity-90">
            <Mail className="h-3 w-3" /> Contact
          </ContactAgentButton>
          {onQuickView && (
            <button type="button" onClick={() => onQuickView(property.id)} className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50">
              <Eye className="h-3 w-3" /> Quick view
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
