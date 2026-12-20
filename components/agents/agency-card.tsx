import Link from 'next/link';
import { BadgeCheck, MapPin, Phone, Globe, Home } from 'lucide-react';
import { agencyAddress, hostOf, type Agency } from '@/lib/agency-utils';

export function AgencyCard({ a }: { a: Agency }) {
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/estate-agents/${a.slug}`} className="text-base font-semibold text-slate-900 hover:text-teal-700">
          {a.name}
        </Link>
        {a.claimed && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
            <BadgeCheck className="h-3.5 w-3.5" /> On Homeverb
          </span>
        )}
      </div>
      <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-500">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span className="line-clamp-2">{agencyAddress(a)}</span>
      </p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {a.phone && (
          <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1 hover:text-teal-700"><Phone className="h-3.5 w-3.5" />{a.phone}</a>
        )}
        {a.website && (
          <a href={a.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-teal-700"><Globe className="h-3.5 w-3.5" />{hostOf(a.website)}</a>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        {a.listing_count > 0 ? (
          <Link href={`/estate-agents/${a.slug}`} className="inline-flex items-center gap-1 font-semibold text-teal-700"><Home className="h-3.5 w-3.5" />{a.listing_count} listings</Link>
        ) : (
          <span className="text-slate-400">No listings yet</span>
        )}
        {!a.claimed && (
          <Link href={`/dashboard/claim?agency=${a.id}`} className="font-semibold text-slate-600 hover:text-teal-700">Claim this agency</Link>
        )}
      </div>
    </div>
  );
}
