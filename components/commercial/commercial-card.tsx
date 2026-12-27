import Link from 'next/link';
import { AgencyLogo } from '@/components/agents/agency-logo';
import { MapPin, Phone, Mail, Maximize } from 'lucide-react';
import { SaveButton } from '@/components/property/saved-provider';
import { StatusBadge } from '@/components/property/status-badge';
import { commercialHeadline, commercialImages, useLabel } from '@/lib/commercial';

export type CommercialCardData = {
  id: string;
  listing_type: string;
  status: string;
  price: number | null;
  display_price: string | null;
  price_qualifier?: string | null;
  title: string | null;
  address_line_1: string | null;
  town: string | null;
  postcode: string | null;
  commercial_use: string | null;
  floor_area_sqft: number | null;
  floor_area_sqm: number | null;
  income_pa: number | null;
  epc_rating: string | null;
  parking_spaces: number | null;
  tenure: string | null;
  created_at: string | null;
  property_images?: { url: string; position: number }[] | null;
  agents?: { name: string | null; phone: string | null; logo_url?: string | null } | null;
};

export function CommercialCard({ p }: { p: CommercialCardData }) {
  const img = commercialImages(p.property_images)[0]?.url;
  const { main, sub } = commercialHeadline(p);
  const rent = p.listing_type === 'rent';
  const where = [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ');
  const facts = [p.epc_rating ? `EPC ${p.epc_rating}` : '', p.parking_spaces ? `${p.parking_spaces} parking` : '', p.tenure ? p.tenure : ''].filter(Boolean);
  const inactive = ['sold', 'let', 'withdrawn'].includes(p.status);
  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <Link href={`/commercial/properties/${p.id}`} className="relative block h-48 bg-slate-100" aria-label={`View ${p.title || 'property'}`}>
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt={p.title || 'Commercial property'} loading="lazy" className={`h-full w-full object-cover ${inactive ? 'grayscale' : ''}`} />
        ) : (
          <span className="flex h-full items-center justify-center text-sm text-slate-400">Photos coming soon</span>
        )}
        <span className={`absolute left-2.5 top-2.5 rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wide shadow-sm ${rent ? 'bg-teal-700 text-white' : 'bg-indigo-700 text-white'}`}>{rent ? 'To let' : 'For sale'}</span>
        {p.status !== 'available' && <span className="absolute right-2.5 top-2.5"><StatusBadge status={p.status} /></span>}
      </Link>
      <div className="bg-teal-700 px-4 py-3 text-white">
        {p.price_qualifier && <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{p.price_qualifier}</p>}
        <p className="text-xl font-bold leading-tight">{main}</p>
        {sub && <p className="mt-0.5 text-xs opacity-90">{sub}</p>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
          <Maximize className="h-3.5 w-3.5 text-slate-400" />{useLabel(p.commercial_use)}
        </p>
        <Link href={`/commercial/properties/${p.id}`} className="mt-1 line-clamp-1 text-sm font-semibold text-teal-800 hover:underline">{p.title || where || 'Commercial property'}</Link>
        <p className="mt-0.5 flex items-start gap-1 text-xs text-slate-500"><MapPin className="mt-0.5 h-3 w-3 shrink-0" /><span className="line-clamp-1">{where}</span></p>
        {facts.length > 0 && <p className="mt-2 text-xs capitalize text-slate-500">{facts.join(' · ')}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
          {p.agents?.phone && (
            <a href={`tel:${p.agents.phone}`} className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700"><Phone className="h-3.5 w-3.5" /> Call</a>
          )}
          <Link href={`/commercial/properties/${p.id}#enquire`} className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#124E50] px-2.5 text-xs font-semibold text-white hover:opacity-90"><Mail className="h-3.5 w-3.5" /> Enquire</Link>
          <SaveButton id={p.id} className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-300 hover:text-red-500" />
        </div>
        {p.agents?.name && (
          <div className="mt-3 flex items-center gap-2.5 border-t border-slate-100 pt-3">
            <AgencyLogo name={p.agents.name} logo={p.agents.logo_url} size={36} />
            <p className="min-w-0 truncate text-xs font-semibold text-slate-700">{p.agents.name}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export const COMMERCIAL_CARD_COLS = `id, listing_type, status, price, display_price, price_qualifier, title, address_line_1, town, postcode, commercial_use, floor_area_sqft, floor_area_sqm, income_pa, epc_rating, parking_spaces, tenure, created_at, property_images (url, position), agents:agency_id!inner (name, phone, status, logo_url)`;
