'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Camera, Video, FileText, Box } from 'lucide-react';
import type { PropertyCardData } from '@/components/property/property-card';
import { BudgetFit } from '@/components/property/budget';
import { daysSince, estimateMonthly, formatMoney, formatPrice, shortDate } from '@/lib/property-utils';
import { usePriceMode } from '@/components/property/price-mode';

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

/** Colour and tag for the price bar on a result card. */
export function cardTone(p: PropertyCardData): { bar: string; tagBg: string; tag: string | null } {
  const reduced = p.previous_price && p.price && p.previous_price > p.price;
  if (['sold', 'let', 'withdrawn'].includes(p.status)) {
    return { bar: 'bg-slate-600', tagBg: 'bg-slate-700', tag: p.status === 'let' ? 'Let' : p.status === 'withdrawn' ? 'Withdrawn' : 'Sold' };
  }
  if (reduced) return { bar: 'bg-red-700', tagBg: 'bg-red-800', tag: 'Reduced' };
  if (p.new_home) return { bar: 'bg-indigo-700', tagBg: 'bg-indigo-900', tag: 'New home' };
  if (p.chain_free) return { bar: 'bg-teal-700', tagBg: 'bg-teal-900', tag: 'Chain free' };
  return { bar: 'bg-teal-700', tagBg: 'bg-teal-900', tag: null };
}

/** Price block drawn on the coloured bar (light text). Respects the Price / Per month switch. */
export function ResultPrice({ p, small = false }: { p: PropertyCardData; small?: boolean }) {
  const mode = usePriceMode();
  const monthly = p.listing_type === 'sale' ? estimateMonthly(p.price) : null;
  const reduced = p.previous_price && p.price && p.previous_price > p.price;
  const big = small ? 'text-xl' : 'text-2xl sm:text-[1.75rem]';
  return (
    <div className="min-w-0">
      <p className="min-h-[12px] text-[10px] font-semibold uppercase tracking-wide opacity-90">{p.price_qualifier || ''}</p>
      {mode === 'monthly' && monthly != null ? (
        <>
          <p className={`${big} font-extrabold leading-tight`}>
            £{monthly.toLocaleString()}<span className="text-sm font-semibold opacity-90"> /month</span>
          </p>
          <p className="text-[11px] opacity-90">Asking {formatPrice(p)} · est. 10% deposit, 5%, 25 yrs</p>
        </>
      ) : (
        <>
          <p className={`${big} font-extrabold leading-tight`}>
            {formatPrice(p)}
            {reduced && <span className="ml-2 text-xs font-medium opacity-90">was <span className="line-through">{formatMoney(p.previous_price!)}</span></span>}
          </p>
          {monthly != null && <p className="text-[11px] opacity-90">est. £{monthly.toLocaleString()} / month</p>}
        </>
      )}
    </div>
  );
}

/** Main photo with a column of thumbnails, a coloured price bar and a status tag. */
export function ResultGallery({
  images,
  alt,
  grayscale,
  badges,
  topRight,
  bar,
  barCls,
  tag,
  tagCls,
  onMore,
  thumbCls = 'w-[110px]',
  className = '',
}: {
  images: { url: string; position: number }[];
  alt: string;
  grayscale?: boolean;
  badges?: React.ReactNode;
  topRight?: React.ReactNode;
  bar: React.ReactNode;
  barCls: string;
  tag: string | null;
  tagCls: string;
  onMore?: () => void;
  thumbCls?: string;
  className?: string;
}) {
  const sorted = images.slice().sort((a, b) => a.position - b.position);
  const [i, setI] = useState(0);
  const n = sorted.length;
  const go = (d: number) => (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setI((v) => (v + d + n) % n);
  };
  const others = sorted.map((im, idx) => ({ im, idx })).filter((x) => x.idx !== i).slice(0, 3);
  const showThumbs = n > 1;
  const gray = grayscale ? 'grayscale' : '';
  return (
    <div className={`flex gap-[3px] bg-white ${className}`}>
      <div className="relative min-w-0 flex-1 overflow-hidden bg-slate-100">
        {n ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={sorted[i].url} alt={alt} loading="lazy" className={`absolute inset-0 h-full w-full object-cover ${gray}`} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">Photos coming soon</div>
        )}
        <div className="absolute left-2 top-2 flex max-w-[78%] flex-wrap items-start gap-1.5">
          {n > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#0d3a3c]/90 px-2 py-1 text-[11px] font-semibold text-white">
              <Camera className="h-3 w-3" />
              {i + 1}/{n}
            </span>
          )}
          {badges}
        </div>
        {topRight && <div className="absolute right-2 top-2">{topRight}</div>}
        {n > 1 && (
          <>
            <button type="button" onClick={go(-1)} aria-label="Previous photo" className="absolute left-2 top-[40%] -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-slate-800 shadow hover:bg-white">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={go(1)} aria-label="Next photo" className="absolute right-2 top-[40%] -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-slate-800 shadow hover:bg-white">
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
        <div className="absolute inset-x-0 bottom-0 flex min-h-[4.5rem] items-stretch text-white">
          <div className={`flex min-w-0 flex-1 flex-col justify-center px-3.5 py-2 ${barCls}`}>{bar}</div>
          {tag && <div className={`flex w-24 shrink-0 items-center justify-center px-2 text-center text-[11px] font-bold uppercase tracking-wide ${tagCls}`}>{tag}</div>}
        </div>
      </div>
      {showThumbs && (
        <div className={`hidden grid-rows-3 gap-[3px] sm:grid ${thumbCls}`}>
          {[0, 1, 2].map((slot) => {
            const t = others[slot];
            if (!t) return <div key={slot} className="bg-slate-100" />;
            const last = slot === 2 && n > 4;
            return (
              <button
                key={t.idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  if (last && onMore) onMore();
                  else setI(t.idx);
                }}
                aria-label={last ? `See all ${n} photos` : `Show photo ${t.idx + 1}`}
                className="relative overflow-hidden bg-slate-100"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.im.url} alt="" loading="lazy" className={`absolute inset-0 h-full w-full object-cover ${gray}`} />
                {last && <span className="absolute inset-0 flex items-center justify-center bg-[#0d3a3c]/55 text-sm font-bold text-white">+{n - 4}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
