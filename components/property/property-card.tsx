'use client';

import Link from 'next/link';
import { AgencyLogo } from '@/components/agents/agency-logo';
import { useRouter } from 'next/navigation';
import { StatusBadge } from '@/components/property/status-badge';
import { Bed, Bath, Maximize, MapPin, Sofa, Phone, Mail, Eye } from 'lucide-react';
import { SaveButton } from '@/components/property/saved-provider';
import { ResultGallery, ResultPrice, cardTone, ListingBadges, MediaIcons } from '@/components/property/listing-bits';
import { estimateMonthly, formatPrice, shortDate } from '@/lib/property-utils';
import { ContactAgentButton } from '@/components/property/contact-agent-sheet';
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
  agency_id?: string | null;
  featured_until?: string | null;
  agency_name?: string | null;
  agency_logo?: string | null;
  /** Set by journey-time search, e.g. '22 min drive to MK9 3EQ' */
  journey?: string | null;
  agency_phone?: string | null;
  agency_email?: string | null;
  branch_name?: string | null;
  created_at?: string | null;
  price_qualifier?: string | null;
  chain_free?: boolean | null;
  new_home?: boolean | null;
  previous_price?: number | null;
  reduced_at?: string | null;
  tenure?: string | null;
  reception_rooms?: number | null;
  virtual_tour_url?: string | null;
  floorplan_url?: string | null;
  video_url?: string | null;
  lease_years?: number | null;
  ground_rent_pa?: number | null;
  service_charge_pa?: number | null;
  open_house_start?: string | null;
  open_house_end?: string | null;
};

export function PropertyCard({
  property,
  onQuickView,
  stacked = false,
}: {
  property: PropertyCardData;
  onQuickView?: (id: string) => void;
  /** Photo above the details even on wide screens (for narrow columns). */
  stacked?: boolean;
}) {
  const router = useRouter();
  const isInactive = ['sold', 'let', 'withdrawn'].includes(property.status);
  const fullLocation = [property.address_line_1, property.town, property.postcode].filter(Boolean).join(', ');
  const go = () => router.push(`/properties/${property.id}`);
  const monthly = property.listing_type === 'sale' ? estimateMonthly(property.price) : null;
  const sqft = property.floor_area_sqm ? Math.round(property.floor_area_sqm * 10.764) : null;
  const tone = cardTone(property);

  return (
    <div className={`group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white card-3d ${stacked ? '' : 'md:flex-row'}`}>
      <ResultGallery
        images={property.images || []}
        alt={property.title || 'Property'}
        grayscale={isInactive}
        className={`h-72 shrink-0 ${stacked ? '' : 'md:h-auto md:min-h-[19.5rem] md:w-[27.5rem]'}`}
        badges={<ListingBadges p={property} className="min-w-0" />}
        topRight={<StatusBadge status={property.status} />}
        bar={<ResultPrice p={property} />}
        barCls={tone.bar}
        tag={tone.tag}
        tagCls={tone.tagBg}
        onMore={onQuickView ? () => onQuickView(property.id) : undefined}
      />

      <div className="flex min-w-0 flex-1 flex-col p-4 md:px-5">
        <button type="button" onClick={go} className="text-left" aria-label={`View ${property.title || 'property'}`}>
          <h3 className="line-clamp-1 text-lg font-bold text-slate-900 group-hover:text-teal-700">{property.title || 'Untitled Property'}</h3>
          <div className="mt-0.5 flex items-start gap-1 text-sm text-slate-500">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="line-clamp-1">{fullLocation || 'Location not specified'}</span>
          </div>
          {property.journey && <p className="mt-1 text-xs font-semibold text-[#124E50]">{property.journey}</p>}
        </button>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
          {property.bedrooms != null && <span className="flex items-center gap-1"><Bed className="h-4 w-4 text-slate-400" />{property.bedrooms}</span>}
          {property.bathrooms != null && <span className="flex items-center gap-1"><Bath className="h-4 w-4 text-slate-400" />{property.bathrooms}</span>}
          {property.reception_rooms != null && <span className="flex items-center gap-1"><Sofa className="h-4 w-4 text-slate-400" />{property.reception_rooms}</span>}
          {sqft != null && <span className="flex items-center gap-1"><Maximize className="h-4 w-4 text-slate-400" />{sqft.toLocaleString()} sq ft</span>}
          {property.property_type && <span className="capitalize">{property.property_type}</span>}
          {property.tenure && <span className="capitalize text-slate-500">{property.tenure}</span>}
        </div>

        {property.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">{property.description}</p>}

        <div className="mt-2"><MediaIcons p={property} /></div>

        {monthly != null && (
          <Link href={`/mortgage-calculator?price=${property.price}`} className="mt-2 text-xs font-semibold text-teal-700 hover:underline" title="Illustrative: 10% deposit, 5% interest, 25 years">
            See monthly cost · est. £{monthly.toLocaleString()}/mo
          </Link>
        )}

        <div className={`mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3 ${stacked ? 'flex-wrap' : 'flex-wrap xl:flex-nowrap'}`}>
          <div className="flex min-w-0 flex-1 items-center gap-2.5 text-xs text-slate-500">
            {property.agency_name && <AgencyLogo name={property.agency_name} logo={property.agency_logo} size={40} />}
            <div className="min-w-0">
              {property.agency_name && <p className="truncate text-[13px] font-semibold text-slate-800">{property.agency_name}</p>}
              {property.created_at && <p className="text-slate-400">Listed on {shortDate(property.created_at)}</p>}
            </div>
          </div>
          <div className={`flex items-center gap-1.5 ${stacked ? 'flex-wrap' : 'flex-wrap xl:shrink-0 xl:flex-nowrap'}`}>
            {onQuickView && (
              <button type="button" onClick={() => onQuickView(property.id)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700">
                <Eye className="h-3.5 w-3.5" /> Quick view
              </button>
            )}
            <CompareButton property={property} />
            {property.agency_phone && (
              <a href={`tel:${property.agency_phone}`} className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700">
                <Phone className="h-3.5 w-3.5" /> Call
              </a>
            )}
            <ContactAgentButton property={property} className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#124E50] px-2.5 text-xs font-semibold text-white hover:opacity-90">
              <Mail className="h-3.5 w-3.5" /> Contact
            </ContactAgentButton>
            <SaveButton
              id={property.id}
              withLabel
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:border-red-300 hover:text-red-600"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
