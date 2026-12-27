import Link from 'next/link';
import { AgencyLogo } from '@/components/agents/agency-logo';
import { BadgeCheck, MapPin, Phone, Globe, Home, Navigation } from 'lucide-react';
import { agencyAddress, hostOf, type Agency } from '@/lib/agency-utils';

const TINTS = ['bg-teal-100 text-teal-800', 'bg-amber-100 text-amber-800', 'bg-sky-100 text-sky-800', 'bg-rose-100 text-rose-800', 'bg-violet-100 text-violet-800', 'bg-emerald-100 text-emerald-800'];

function Avatar({ name, className = '' }: { name: string; className?: string }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-xl text-xl font-extrabold ${TINTS[Math.abs(h) % TINTS.length]} ${className}`} aria-hidden>
      {initials || '?'}
    </div>
  );
}

export function AgencyCard({
  a,
  variant = 'row',
  highlighted,
  onHover,
}: {
  a: Agency;
  variant?: 'row' | 'compact';
  highlighted?: boolean;
  onHover?: (id: string | null) => void;
}) {
  const compact = variant === 'compact';
  return (
    <div
      onMouseEnter={() => onHover?.(a.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`flex gap-4 rounded-xl border bg-white card-3d ${compact ? 'p-3' : 'p-4 sm:p-5'} ${highlighted ? 'border-teal-600 ring-2 ring-teal-600/15' : 'border-slate-200'}`}
    >
      {a.logo_url ? (
        <AgencyLogo name={a.name} logo={a.logo_url} size={compact ? 48 : 80} className="rounded-xl" />
      ) : (
        <Avatar name={a.name} className={compact ? 'h-12 w-12 text-base' : 'h-16 w-16 sm:h-20 sm:w-20 sm:text-2xl'} />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/estate-agents/${a.slug}`} className={`font-bold text-slate-900 hover:text-teal-700 ${compact ? 'text-sm' : 'text-base sm:text-lg'}`}>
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
        {a.distance_miles != null && (
          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-teal-700"><Navigation className="h-3 w-3" />{a.distance_miles.toFixed(1)} miles away</p>
        )}
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
          {a.phone && (
            <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1 hover:text-teal-700"><Phone className="h-3.5 w-3.5" />{a.phone}</a>
          )}
          {a.website && !compact && (
            <a href={a.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-teal-700"><Globe className="h-3.5 w-3.5" />{hostOf(a.website)}</a>
          )}
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs" style={{ marginTop: compact ? 10 : 12 }}>
          {a.listing_count > 0 ? (
            <Link href={`/estate-agents/${a.slug}`} className="inline-flex items-center gap-1 font-semibold text-teal-700"><Home className="h-3.5 w-3.5" />{a.listing_count} {a.listing_count === 1 ? 'property' : 'properties'}</Link>
          ) : (
            <span className="text-slate-400">No listings yet</span>
          )}
          <div className="flex items-center gap-3">
            {!a.claimed && (
              <Link href={`/dashboard/claim?agency=${a.id}`} className="font-semibold text-slate-600 hover:text-teal-700">Claim this agency</Link>
            )}
            {!compact && <Link href={`/estate-agents/${a.slug}`} className="rounded-lg bg-[#124E50] px-3 py-1.5 font-semibold text-white hover:opacity-90">View agent</Link>}
          </div>
        </div>
      </div>
    </div>
  );
}
