'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RouteSheet } from '@/components/property/route-sheet';
import { BadgeCheck, Globe, Home, MapPin, Navigation, Phone } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { hostOf } from '@/lib/agency-utils';
import type { NearbyAgent } from '@/components/property/nearby-agents';

const TINTS = ['bg-teal-100 text-teal-800', 'bg-amber-100 text-amber-800', 'bg-sky-100 text-sky-800', 'bg-rose-100 text-rose-800', 'bg-violet-100 text-violet-800', 'bg-emerald-100 text-emerald-800'];
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
const tint = (n: string) => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) | 0; return TINTS[Math.abs(h) % TINTS.length]; };

/** Slide-over preview of an estate agent, opened from a pin on the map. */
export function AgentQuickView({ agent, onClose }: { agent: NearbyAgent | null; onClose: () => void }) {
  const a = agent;
  const [route, setRoute] = useState(false);
  const addr = a ? [a.street, a.city, a.postcode].filter(Boolean).join(', ') : '';
  return (
    <Sheet open={!!a} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md">
        {a && (
          <>
            <div className="border-b border-slate-100 p-6 pr-12">
              <div className={`flex h-16 w-16 items-center justify-center rounded-xl text-2xl font-extrabold ${tint(a.name)}`} aria-hidden>{initials(a.name)}</div>
              <SheetTitle className="mt-4 text-xl font-extrabold text-slate-900">{a.name}</SheetTitle>
              <SheetDescription className="sr-only">Estate agent details</SheetDescription>
              {a.claimed && <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><BadgeCheck className="h-3.5 w-3.5" />On Homeverb</span>}
            </div>
            <div className="space-y-4 p-6 text-sm text-slate-700">
              {addr && <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{addr}</p>}
              {Number.isFinite(a.miles) && <p className="flex items-center gap-2 text-teal-700"><Navigation className="h-4 w-4 shrink-0" />{a.miles.toFixed(1)} miles from your search</p>}
              {a.phone && <a href={`tel:${a.phone}`} className="flex items-center gap-2 hover:text-teal-700"><Phone className="h-4 w-4 shrink-0 text-slate-400" />{a.phone}</a>}
              {a.website && <a href={a.website} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-2 hover:text-teal-700"><Globe className="h-4 w-4 shrink-0 text-slate-400" />{hostOf(a.website)}</a>}
              {a.listing_count > 0 && <p className="flex items-center gap-2 font-semibold text-teal-700"><Home className="h-4 w-4 shrink-0" />{a.listing_count} {a.listing_count === 1 ? 'property' : 'properties'} on Homeverb</p>}
            </div>
            <div className="mt-auto flex gap-3 border-t border-slate-100 p-6">
              <button type="button" onClick={() => setRoute(true)} className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-center text-sm font-semibold text-slate-800 hover:bg-slate-50">Directions</button>
              <Link href={`/estate-agents/${a.slug}`} className="flex-1 rounded-lg bg-[#124E50] px-4 py-2.5 text-center text-sm font-semibold text-white hover:opacity-90">Full profile</Link>
            </div>
          </>
        )}
      </SheetContent>
      {a && <RouteSheet open={route} onClose={() => setRoute(false)} to={[a.lat, a.lng]} name={a.name} />}
    </Sheet>
  );
}
