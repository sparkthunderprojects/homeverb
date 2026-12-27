'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AgencyLogo } from '@/components/agents/agency-logo';
import { MapPin, Phone, Mail, CalendarDays, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { StatusBadge } from '@/components/property/status-badge';
import { ListingBadges } from '@/components/property/listing-bits';
import { SaveButton } from '@/components/property/saved-provider';
import { CompareButton } from '@/components/property/compare-button';
import { ContactAgentButton } from '@/components/property/contact-agent-sheet';
import { NearbyPlaces } from '@/components/property/nearby-places';
import { usePriceMode } from '@/components/property/price-mode';
import { estimateMonthly, formatMoney, formatPrice, shortDate } from '@/lib/property-utils';
import type { PropertyCardData } from '@/components/property/property-card';

type Tab = 'photos' | 'floorplan' | 'video' | 'tour';
const isImage = (u: string) => /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(u);

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="text-sm font-semibold capitalize text-slate-900">{value}</p>
    </div>
  );
}

/** Slide-over preview of a listing, opened from the results. Previous / Next move through the current search. */
export function QuickView({
  properties,
  openId,
  onChange,
}: {
  properties: PropertyCardData[];
  openId: string | null;
  onChange: (id: string | null) => void;
}) {
  const index = useMemo(() => properties.findIndex((p) => p.id === openId), [properties, openId]);
  const p = index >= 0 ? properties[index] : null;
  const [tab, setTab] = useState<Tab>('photos');
  const [photo, setPhoto] = useState(0);
  const mode = usePriceMode();

  useEffect(() => {
    setTab('photos');
    setPhoto(0);
  }, [openId]);

  const step = (d: number) => {
    if (index < 0 || !properties.length) return;
    onChange(properties[(index + d + properties.length) % properties.length].id);
  };

  useEffect(() => {
    if (!p) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, index, properties]);

  return (
    <Sheet open={!!p} onOpenChange={(o) => !o && onChange(null)}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        {p && <QuickBody p={p} index={index} total={properties.length} tab={tab} setTab={setTab} photo={photo} setPhoto={setPhoto} step={step} mode={mode} />}
      </SheetContent>
    </Sheet>
  );
}

function QuickBody({
  p, index, total, tab, setTab, photo, setPhoto, step, mode,
}: {
  p: PropertyCardData; index: number; total: number; tab: Tab; setTab: (t: Tab) => void;
  photo: number; setPhoto: (n: number) => void; step: (d: number) => void; mode: 'price' | 'monthly';
}) {
  const images = (p.images || []).slice().sort((a, b) => a.position - b.position);
  const fullLocation = [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ');
  const monthly = p.listing_type === 'sale' ? estimateMonthly(p.price) : null;
  const reduced = p.previous_price && p.price && p.previous_price > p.price;
  const sqft = p.floor_area_sqm ? Math.round(p.floor_area_sqm * 10.764) : null;
  const inactive = ['sold', 'let', 'withdrawn'].includes(p.status);
  const tabs: { id: Tab; label: string }[] = [{ id: 'photos', label: 'Photos' }];
  if (p.floorplan_url) tabs.push({ id: 'floorplan', label: 'Floorplan' });
  if (p.video_url) tabs.push({ id: 'video', label: 'Video' });
  if (p.virtual_tour_url) tabs.push({ id: 'tour', label: 'Virtual tour' });
  const media = tab === 'floorplan' ? p.floorplan_url : tab === 'video' ? p.video_url : p.virtual_tour_url;
  const mediaLabel = tab === 'floorplan' ? 'floorplan' : tab === 'video' ? 'video' : 'virtual tour';

  return (
    <>
      <SheetTitle className="sr-only">{p.title || fullLocation || 'Property'}</SheetTitle>
      <SheetDescription className="sr-only">Quick view of this property. Use the previous and next buttons to move through your search results.</SheetDescription>

      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-2.5 pr-12">
        <button type="button" onClick={() => step(-1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" aria-label="Previous property">
          <ChevronLeft className="h-4 w-4" /> Previous
        </button>
        <span className="text-xs text-slate-500">{index + 1} of {total} in this search</span>
        <button type="button" onClick={() => step(1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" aria-label="Next property">
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="relative h-64 bg-slate-100 sm:h-72">
          {tab === 'photos' ? (
            images.length ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={images[photo]?.url} alt={p.title || 'Property'} className={`h-full w-full object-cover ${inactive ? 'grayscale' : ''}`} />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">Photos coming soon</div>
            )
          ) : media && tab === 'floorplan' && isImage(media) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={media} alt="Floorplan" className="h-full w-full bg-white object-contain" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-slate-600">Open the {mediaLabel} in a new tab.</p>
              {media && (
                <a href={media} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#124E50] px-4 text-sm font-semibold text-white hover:opacity-90">
                  <ExternalLink className="h-4 w-4" /> Open {mediaLabel}
                </a>
              )}
            </div>
          )}
          {tab === 'photos' && images.length > 1 && (
            <>
              <button type="button" onClick={() => setPhoto((photo - 1 + images.length) % images.length)} aria-label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white"><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" onClick={() => setPhoto((photo + 1) % images.length)} aria-label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white"><ChevronRight className="h-5 w-5" /></button>
              <span className="absolute left-3 top-3 rounded-md bg-[#0d3a3c]/90 px-2 py-1 text-xs font-semibold text-white">{photo + 1}/{images.length}</span>
            </>
          )}
          <div className="absolute right-3 top-3"><StatusBadge status={p.status} /></div>
        </div>
        {tab === 'photos' && images.length > 1 && (
          <div className="flex gap-1 overflow-x-auto bg-white p-1">
            {images.map((im, i) => (
              <button key={im.url + i} type="button" onClick={() => setPhoto(i)} aria-label={`Show photo ${i + 1}`} className={`h-14 w-20 shrink-0 overflow-hidden ${i === photo ? 'ring-2 ring-teal-600 ring-offset-1' : ''}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.url} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
        {tabs.length > 1 && (
          <div className="flex border-b border-slate-200 px-3" role="tablist">
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`h-11 border-b-[3px] px-3.5 text-sm font-semibold ${tab === t.id ? 'border-teal-600 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                {t.label}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              {p.price_qualifier && <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{p.price_qualifier}</p>}
              {mode === 'monthly' && monthly != null ? (
                <>
                  <p className="text-3xl font-extrabold text-slate-900">£{monthly.toLocaleString()}<span className="text-base font-semibold text-slate-500"> /month</span></p>
                  <p className="text-xs text-slate-500">Asking {formatPrice(p)} · est. 10% deposit, 5%, 25 yrs</p>
                </>
              ) : (
                <>
                  <p className="text-3xl font-extrabold text-slate-900">
                    {formatPrice(p)}
                    {reduced && <span className="ml-2 text-sm font-medium text-red-600">was <span className="line-through">{formatMoney(p.previous_price!)}</span></span>}
                  </p>
                  {monthly != null && (
                    <Link href={`/mortgage-calculator?price=${p.price}`} className="text-sm font-semibold text-teal-700 hover:underline">
                      See monthly cost · est. £{monthly.toLocaleString()}/mo
                    </Link>
                  )}
                </>
              )}
            </div>
            <ListingBadges p={p} className="max-w-[45%] justify-end" />
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">{p.title || 'Untitled property'}</h2>
            <p className="mt-0.5 flex items-start gap-1 text-sm text-slate-500"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{fullLocation || 'Location not specified'}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {p.bedrooms != null && <Fact label="Bedrooms" value={String(p.bedrooms)} />}
            {p.bathrooms != null && <Fact label="Bathrooms" value={String(p.bathrooms)} />}
            {p.reception_rooms != null && <Fact label="Receptions" value={String(p.reception_rooms)} />}
            {sqft != null && <Fact label="Size" value={`${sqft.toLocaleString()} sq ft`} />}
            {p.property_type && <Fact label="Type" value={p.property_type} />}
            {p.tenure && <Fact label="Tenure" value={p.tenure} />}
            {p.lease_years != null && <Fact label="Lease remaining" value={`${p.lease_years} years`} />}
            {p.ground_rent_pa != null && <Fact label="Ground rent" value={`${formatMoney(p.ground_rent_pa)} a year`} />}
            {p.service_charge_pa != null && <Fact label="Service charge" value={`${formatMoney(p.service_charge_pa)} a year`} />}
          </div>

          {p.description && <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{p.description}</p>}

          <NearbyPlaces lat={p.latitude} lng={p.longitude} postcode={p.postcode} />

          <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm">
            <AgencyLogo name={p.agency_name || 'Estate agent'} logo={p.agency_logo} size={48} />
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">{p.agency_name || 'Estate agent'}{p.branch_name ? `, ${p.branch_name}` : ''}</p>
              {p.created_at && <p className="text-xs text-slate-500">Listed on {shortDate(p.created_at)}</p>}
              {p.agency_phone && <p className="mt-1 text-slate-700">{p.agency_phone}</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2 border-t border-slate-200 bg-white p-4">
        <div className="grid grid-cols-3 gap-2">
          <ContactAgentButton property={p} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#124E50] text-sm font-semibold text-white hover:opacity-90">
            <Mail className="h-4 w-4" /> Email agent
          </ContactAgentButton>
          {p.agency_phone ? (
            <a href={`tel:${p.agency_phone}`} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50"><Phone className="h-4 w-4" /> Call</a>
          ) : (
            <span className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-200 text-sm text-slate-400">No phone</span>
          )}
          <ContactAgentButton property={p} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50">
            <CalendarDays className="h-4 w-4" /> Book a viewing
          </ContactAgentButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SaveButton id={p.id} withLabel className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:border-red-300 hover:text-red-600" />
          <CompareButton property={p} />
          <Link href={`/properties/${p.id}`} className="ml-auto text-sm font-semibold text-teal-700 hover:underline">View full property page ›</Link>
        </div>
      </div>
    </>
  );
}
