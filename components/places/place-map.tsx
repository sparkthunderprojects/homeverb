'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { MapPin } from 'lucide-react';

const Inner = dynamic(() => import('./place-map-inner'), { ssr: false, loading: () => <div className="h-[190px] bg-slate-100" /> });

/** Small map card with a link into the full results map. */
export function PlaceMapCard({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  return (
    <div className="mb-4 overflow-hidden rounded-[3px] border border-slate-200 bg-white">
      <div className="relative">
        <span className="absolute left-2 top-2 z-[500] rounded-[3px] bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm">Approximate location</span>
        <Inner lat={lat} lng={lng} name={name} />
      </div>
      <Link href={`/properties?location=${encodeURIComponent(name)}&view=map`} className="flex items-center justify-center gap-2 border-t border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"><MapPin className="h-4 w-4" aria-hidden /> Show results on map</Link>
    </div>
  );
}
