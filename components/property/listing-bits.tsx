'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Camera, Video, FileText, Box } from 'lucide-react';
import type { PropertyCardData } from '@/components/property/property-card';
import { BudgetFit } from '@/components/property/budget';
import { daysSince, formatMoney, shortDate } from '@/lib/property-utils';

export function ListingBadges({ p, className = '' }: { p: PropertyCardData; className?: string }) {
  const age = daysSince(p.created_at);
  const reduced = p.previous_price && p.price && p.previous_price > p.price;
  const tags: { label: string; cls: string }[] = [];
  if (reduced) tags.push({ label: `Reduced${p.reduced_at ? ' on ' + shortDate(p.reduced_at) : ''}`, cls: 'bg-red-600 text-white' });
  if (p.new_home) tags.push({ label: 'New home', cls: 'bg-indigo-600 text-white' });
  else if (age != null && age <= 7) tags.push({ label: 'Just added', cls: 'bg-teal-700 text-white' });
  if (p.chain_free) tags.push({ label: 'Chain free', cls: 'bg-white text-slate-800 ring-1 ring-slate-300' });
  const openNow = p.open_house_end && new Date(p.open_house_end).getTime() > Date.now();
  if (openNow) tags.push({ label: `Open house ${shortDate(p.open_house_start || p.open_house_end!)}`, cls: 'bg-amber-500 text-white' });
  if (!tags.length && !(p.price && p.listing_type === 'sale')) return null;
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {tags.map((t) => (
        <span key={t.label} className={`rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wide shadow-sm ${t.cls}`}>
          {t.label}
        </span>
      ))}
      <BudgetFit price={p.price} listingType={p.listing_type} />
    </div>
  );
}

export function ReducedFrom({ p }: { p: PropertyCardData }) {
  if (!(p.previous_price && p.price && p.previous_price > p.price)) return null;
  return (
    <span className="ml-2 text-xs font-medium text-red-600">
      was <span className="line-through">{formatMoney(p.previous_price)}</span>
    </span>
  );
}

export function MediaIcons({ p }: { p: PropertyCardData }) {
  const items = [
    p.video_url && { Icon: Video, label: 'Video' },
    p.floorplan_url && { Icon: FileText, label: 'Floorplan' },
    p.virtual_tour_url && { Icon: Box, label: 'Virtual tour' },
  ].filter(Boolean) as { Icon: typeof Video; label: string }[];
  if (!items.length) return null;
  return (
    <div className="flex gap-1.5 text-slate-500">
      {items.map(({ Icon, label }) => (
        <span key={label} title={label} className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium">
          <Icon className="h-3 w-3" />
          {label}
        </span>
      ))}
    </div>
  );
}

/** Photo carousel with arrows and a counter, like Rightmove / Zoopla. */
export function CardGallery({
  images,
  alt,
  grayscale,
  children,
  className = '',
}: {
  images: { url: string; position: number }[];
  alt: string;
  grayscale?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  const sorted = images.slice().sort((a, b) => a.position - b.position);
  const [i, setI] = useState(0);
  const go = (d: number) => (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setI((v) => (v + d + sorted.length) % sorted.length);
  };
  return (
    <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
      {sorted.length ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={sorted[i].url} alt={alt} loading="lazy" className={`h-full w-full object-cover ${grayscale ? 'grayscale' : ''}`} />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-sm text-slate-400">Photos coming soon</div>
      )}
      {sorted.length > 1 && (
        <>
          <button type="button" onClick={go(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1 text-slate-800 shadow hover:bg-white">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={go(1)} aria-label="Next photo" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1 text-slate-800 shadow hover:bg-white">
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
      {sorted.length > 0 && (
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white">
          <Camera className="h-3 w-3" />
          {i + 1}/{sorted.length}
        </span>
      )}
      {children}
    </div>
  );
}
