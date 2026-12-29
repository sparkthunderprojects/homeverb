'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { createPortal } from 'react-dom';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { X, SlidersHorizontal } from 'lucide-react';
import { modeFromParam, modeToParam, TEXT_SWITCHES, TEXT_SWITCH_KEYS, type Mode } from '@/lib/keyword-search';

export interface FilterState {
  listing_type: string;
  location: string;
  property_types: string[];
  min_price: string;
  max_price: string;
  min_bedrooms: string;
  max_bedrooms: string;
  radius: string;
  keywords: string;
  tenure: string;
  chain_free: boolean;
  new_home: Mode;
  shared_ownership: Mode;
  retirement: Mode;
  auction: Mode;
  reduced: boolean;
  open_house: boolean;
  complete: boolean;
  no_ground_rent: boolean;
  min_lease: string;
}

const defaultFilters: FilterState = {
  listing_type: '',
  location: '',
  property_types: [],
  min_price: '',
  max_price: '',
  min_bedrooms: '',
  max_bedrooms: '',
  radius: '',
  keywords: '',
  tenure: '',
  chain_free: false,
  new_home: 'include',
  shared_ownership: 'include',
  retirement: 'include',
  auction: 'include',
  reduced: false,
  open_house: false,
  complete: false,
  no_ground_rent: false,
  min_lease: '',
};

const propertyTypeOptions = [
  { value: 'detached', label: 'Houses' },
  { value: 'semi-detached', label: 'Semi-Detached' },
  { value: 'terraced', label: 'Terraced' },
  { value: 'flat', label: 'Flats' },
  { value: 'bungalow', label: 'Bungalows' },
  { value: 'maisonette', label: 'Maisonettes' },
  { value: 'land', label: 'Land' },
  { value: 'commercial', label: 'Other' },
];

const priceRanges = [
  { label: 'Up to £150k', min: '', max: '150000' },
  { label: '£150k - £250k', min: '150000', max: '250000' },
  { label: '£250k - £350k', min: '250000', max: '350000' },
  { label: '£350k - £500k', min: '350000', max: '500000' },
  { label: '£500k - £750k', min: '500000', max: '750000' },
  { label: '£750k+', min: '750000', max: '' },
];

const bedroomOptions = [
  { value: '', label: 'Any' },
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: '4', label: '4' },
  { value: '5', label: '5+' },
];

export function FilterPanel({ resultCount, triggerClassName }: { resultCount: number; triggerClassName?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Memoize current filters to prevent unnecessary re-render state resets
  const current: FilterState = useMemo(() => {
    return {
      listing_type: searchParams.get('listing_type') || '',
      location: searchParams.get('location') || '',
      property_types: searchParams.get('property_type') ? searchParams.get('property_type')!.split(',') : [],
      min_price: searchParams.get('min_price') || '',
      max_price: searchParams.get('max_price') || '',
      min_bedrooms: searchParams.get('bedrooms') || '',
      max_bedrooms: searchParams.get('max_bedrooms') || '',
      radius: searchParams.get('radius') || '',
      keywords: searchParams.get('keywords') || '',
      tenure: searchParams.get('tenure') || '',
      chain_free: searchParams.get('chain_free') === '1',
      new_home: modeFromParam(searchParams.get('new_home')),
      shared_ownership: modeFromParam(searchParams.get('shared_ownership')),
      retirement: modeFromParam(searchParams.get('retirement')),
      auction: modeFromParam(searchParams.get('auction')),
      reduced: searchParams.get('reduced') === '1',
      open_house: searchParams.get('open_house') === '1',
      complete: searchParams.get('complete') === '1',
      no_ground_rent: searchParams.get('no_ground_rent') === '1',
      min_lease: searchParams.get('min_lease') || '',
    };
  }, [searchParams]);

  const [draft, setDraft] = useState<FilterState>(current);
  const draftRef = useRef<FilterState>(current);
  // the query string we last sent, so we can tell our own changes from outside ones (back button, a link)
  const appliedKey = useRef(searchParams.toString());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [pending, startTransition] = useTransition();
  const busy = pending || waiting;

  // Only an outside change (not our own live update) replaces what is in the drawer
  useEffect(() => {
    const key = searchParams.toString();
    if (key !== appliedKey.current) {
      appliedKey.current = key;
      draftRef.current = current;
      setDraft(current);
    }
  }, [current, searchParams]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const closeRef = useRef<() => void>(() => {});
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const buildUrl = useCallback((filters: FilterState) => {
    const params = new URLSearchParams();
    if (filters.listing_type) params.set('listing_type', filters.listing_type);
    if (filters.location) params.set('location', filters.location);
    if (filters.property_types.length > 0) params.set('property_type', filters.property_types.join(','));
    if (filters.min_price) params.set('min_price', filters.min_price);
    if (filters.max_price) params.set('max_price', filters.max_price);
    if (filters.min_bedrooms) params.set('bedrooms', filters.min_bedrooms);
    if (filters.max_bedrooms) params.set('max_bedrooms', filters.max_bedrooms);
    if (filters.radius) params.set('radius', filters.radius);
    if (filters.keywords) params.set('keywords', filters.keywords);
    if (filters.tenure) params.set('tenure', filters.tenure);
    if (filters.chain_free) params.set('chain_free', '1');
    for (const k of ['new_home', 'shared_ownership', 'retirement', 'auction'] as const) {
      const v = modeToParam(filters[k]);
      if (v) params.set(k, v);
    }
    if (filters.reduced) params.set('reduced', '1');
    if (filters.open_house) params.set('open_house', '1');
    if (filters.complete) params.set('complete', '1');
    if (filters.no_ground_rent) params.set('no_ground_rent', '1');
    if (filters.min_lease) params.set('min_lease', filters.min_lease);
    // keep the exact position picked from a suggestion, as long as the location text is unchanged
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    if (lat && lng && filters.location && filters.location === (searchParams.get('location') || '')) {
      params.set('lat', lat);
      params.set('lng', lng);
    }
    const poly = searchParams.get('poly');
    if (poly) params.set('poly', poly);
    const sort = searchParams.get('sort');
    if (sort) params.set('sort', sort);
    const qs = params.toString();
    return `/properties${qs ? `?${qs}` : ''}`;
  }, [searchParams]);

  // Send the drawer's choices to the page without a reload: the results and the count update in place
  const send = useCallback((filters: FilterState) => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    setWaiting(false);
    const url = buildUrl(filters);
    const qs = url.split('?')[1] || '';
    if (qs === appliedKey.current) return;
    appliedKey.current = qs;
    startTransition(() => router.replace(url, { scroll: false }));
  }, [buildUrl, router]);

  // Buttons and tick boxes act at once; typing waits a moment (Enter sends straight away)
  const update = (patch: Partial<FilterState>, delay = 0) => {
    const next = { ...draftRef.current, ...patch };
    draftRef.current = next;
    setDraft(next);
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (delay > 0) {
      setWaiting(true);
      timer.current = setTimeout(() => send(draftRef.current), delay);
    } else {
      send(next);
    }
  };

  const flush = () => { if (timer.current) send(draftRef.current); };
  const close = () => { flush(); setOpen(false); };
  closeRef.current = close;

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const clearFilters = () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    setWaiting(false);
    draftRef.current = defaultFilters;
    setDraft(defaultFilters);
    appliedKey.current = '';
    startTransition(() => router.replace('/properties', { scroll: false }));
  };

  const hasActiveFilters =
    Boolean(current.listing_type) ||
    Boolean(current.location) ||
    current.property_types.length > 0 ||
    Boolean(current.min_price) ||
    Boolean(current.max_price) ||
    Boolean(current.min_bedrooms) ||
    Boolean(current.max_bedrooms) ||
    Boolean(current.radius) ||
    Boolean(current.keywords) ||
    Boolean(current.tenure) ||
    current.chain_free ||
    current.new_home !== 'include' ||
    current.shared_ownership !== 'include' ||
    current.retirement !== 'include' ||
    current.auction !== 'include' ||
    current.reduced ||
    current.open_house ||
    current.complete ||
    current.no_ground_rent ||
    Boolean(current.min_lease);

  const activeCount = [
    current.listing_type,
    current.location,
    current.property_types.length > 0 ? 'types' : '',
    current.min_price,
    current.max_price,
    current.min_bedrooms,
    current.max_bedrooms,
    current.radius,
    current.keywords,
    current.tenure,
    current.chain_free ? 'c' : '',
    current.new_home !== 'include' ? 'n' : '',
    current.shared_ownership !== 'include' ? 's' : '',
    current.retirement !== 'include' ? 'e' : '',
    current.auction !== 'include' ? 'a' : '',
    current.reduced ? 'r' : '',
    current.open_house ? 'o' : '',
    current.complete ? 'p' : '',
    current.no_ground_rent ? 'g' : '',
    current.min_lease,
  ].filter(Boolean).length;

  const togglePropertyType = (value: string) => {
    const prev = draftRef.current.property_types;
    update({ property_types: prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value] });
  };

  const selectPriceRange = (range: { min: string; max: string }) => {
    const d = draftRef.current;
    const isSelected = d.min_price === range.min && d.max_price === range.max;
    update({ min_price: isSelected ? '' : range.min, max_price: isSelected ? '' : range.max });
  };

  const isPriceRangeSelected = (range: { min: string; max: string }) => {
    return draft.min_price === range.min && draft.max_price === range.max;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={triggerClassName || "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-teal-400 hover:bg-teal-50"}
      >
        <SlidersHorizontal className="h-4 w-4" />
        Filters
        {hasActiveFilters && (
          <span className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
            {activeCount}
          </span>
        )}
      </button>

      {/* Slide-over Drawer Wrapper: placed on the page body so no parent layer can hide its top */}
      {mounted && createPortal(
      <div className={`fixed inset-0 z-[200] ${open ? 'pointer-events-auto' : 'pointer-events-none'}`}>
        {/* Backdrop */}
        <div
          className={`fixed inset-0 glass-overlay transition-opacity duration-300 ${
            open ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={close}
          aria-hidden="true"
        />

        {/* Panel Container */}
        <div
          className={`fixed inset-y-0 left-0 flex w-full max-w-md transform sm:max-w-[560px] lg:max-w-[640px] glass-panel transition-transform duration-300 ease-in-out ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Search filters"
        >
          <div className="flex h-full w-full flex-col overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b glass-bar px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Filters</h2>
                <p className="text-xs text-slate-500" aria-live="polite">
                  {busy ? 'Updating…' : `${resultCount} ${resultCount === 1 ? 'property' : 'properties'} matching`}
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-6 px-5 py-5">
              {/* Listing type */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Listing type</label>
                <div className="flex gap-2">
                  {[
                    { value: '', label: 'All' },
                    { value: 'sale', label: 'For Sale' },
                    { value: 'rent', label: 'To Rent' },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => update({ listing_type: opt.value })}
                      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        draft.listing_type === opt.value
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-white/60 bg-white/55 text-slate-700 hover:bg-white/80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Location */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Location</label>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => update({ location: e.target.value }, 800)}
                  onKeyDown={(e) => { if (e.key === 'Enter') flush(); }}
                  placeholder="Town, city, postcode or area"
                  className="w-full rounded-lg border border-slate-300/70 bg-white/60 px-3 py-2 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
                />
              </div>

              {/* Property type */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Property type</label>
                <div className="grid grid-cols-2 gap-2">
                  {propertyTypeOptions.map((t) => (
                    <label
                      key={t.value}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/60 bg-white/45 px-3 py-2 text-sm transition hover:bg-white/70"
                    >
                      <input
                        type="checkbox"
                        checked={draft.property_types.includes(t.value)}
                        onChange={() => togglePropertyType(t.value)}
                        className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-slate-700">{t.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Price range */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Price range</label>
                <div className="grid grid-cols-2 gap-2">
                  {priceRanges.map((range) => (
                    <button
                      type="button"
                      key={range.label}
                      onClick={() => selectPriceRange(range)}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        isPriceRangeSelected(range)
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-white/60 bg-white/55 text-slate-700 hover:bg-white/80'
                      }`}
                    >
                      {range.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bedrooms */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Bedrooms</label>
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <p className="mb-1 text-xs text-slate-500">Min beds</p>
                    <select
                      value={draft.min_bedrooms}
                      onChange={(e) => update({ min_bedrooms: e.target.value })}
                      className="w-full rounded-lg border border-slate-300/70 bg-white/60 px-3 py-2 text-sm outline-none transition focus:border-teal-600"
                    >
                      {bedroomOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex-1">
                    <p className="mb-1 text-xs text-slate-500">Max beds</p>
                    <select
                      value={draft.max_bedrooms}
                      onChange={(e) => update({ max_bedrooms: e.target.value })}
                      className="w-full rounded-lg border border-slate-300/70 bg-white/60 px-3 py-2 text-sm outline-none transition focus:border-teal-600"
                    >
                      {bedroomOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Radius */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Search radius</label>
                <select
                  value={draft.radius}
                  onChange={(e) => update({ radius: e.target.value })}
                  className="w-full rounded-lg border border-slate-300/70 bg-white/60 px-3 py-2 text-sm outline-none focus:border-teal-600"
                >
                  <option value="">This area only</option>
                  {['0.25', '0.5', '1', '3', '5', '10', '15', '20', '30', '40'].map((r) => (
                    <option key={r} value={r}>Within {r} {r === '1' ? 'mile' : 'miles'}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-500">Needs a town or postcode in Location.</p>
              </div>

              {/* Include, exclude & show only */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Include, exclude &amp; show only</label>
                <div className="space-y-2">
                  {([
                    ['new_home', 'New build homes'],
                    ['shared_ownership', TEXT_SWITCHES.shared_ownership.label],
                    ['retirement', TEXT_SWITCHES.retirement.label],
                    ['auction', TEXT_SWITCHES.auction.label],
                  ] as const).map(([k, l]) => (
                    <div key={k} className="grid grid-cols-[1fr_auto] items-center gap-3">
                      <span className="text-sm text-slate-700">{l}</span>
                      <div role="radiogroup" aria-label={l} className="grid grid-cols-3 overflow-hidden rounded-lg border border-slate-300 text-sm font-semibold">
                        {([['include', 'Include'], ['exclude', 'Exclude'], ['only', 'Show only']] as const).map(([m, ml]) => (
                          <button
                            type="button"
                            key={m}
                            role="radio"
                            aria-checked={draft[k] === m}
                            onClick={() => update({ [k]: m })}
                            className={`px-3 py-2 transition ${draft[k] === m ? 'bg-[#124E50] text-white' : 'bg-white/55 text-slate-800 hover:bg-white/80'}`}
                          >
                            {ml}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-500">New build uses the agent&apos;s new home tick. The others look for those words in the listing, so a home is only found if the agent has said so.</p>
              </div>

              {/* Keywords */}
              <div>
                <label htmlFor="filter-keywords" className="mb-2 block text-sm font-semibold text-slate-900">Keywords</label>
                <input
                  id="filter-keywords"
                  type="text"
                  value={draft.keywords}
                  onChange={(e) => update({ keywords: e.target.value }, 600)}
                  onKeyDown={(e) => { if (e.key === 'Enter') flush(); }}
                  placeholder={'e.g. conservatory or "double garage"'}
                  className="w-full rounded-lg border border-slate-300/70 bg-white/60 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
                <p className="mt-1 text-xs text-slate-500">Search for phrases by using quotation marks e.g. &ldquo;double garage&rdquo;, or exclude terms by prefixing them with a minus sign e.g. -studio. Homes must mention every word you add.</p>
              </div>

              {/* Tenure */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Tenure</label>
                <div className="flex gap-2">
                  {[['', 'Any'], ['freehold', 'Freehold'], ['leasehold', 'Leasehold']].map(([v, l]) => (
                    <button
                      type="button"
                      key={v}
                      onClick={() => update({ tenure: v })}
                      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium ${draft.tenure === v ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 text-slate-700'}`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Extras */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Show only</label>
                <div className="space-y-2">
                  {([['chain_free', 'Chain free'], ['reduced', 'Reduced price'], ['open_house', 'Open house coming up'], ['complete', 'Complete listings only (size, EPC, tenure, council tax)'], ['no_ground_rent', 'No ground rent']] as const).map(([k, l]) => (
                    <label key={k} className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/60 bg-white/45 px-3 py-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={draft[k]}
                        onChange={(e) => update({ [k]: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 text-teal-600"
                      />
                      {l}
                    </label>
                  ))}
                </div>
                <label className="mt-3 block text-xs font-medium text-slate-600">Minimum lease remaining
                  <select value={draft.min_lease} onChange={(e) => update({ min_lease: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    <option value="">Any</option><option value="80">80+ years</option><option value="99">99+ years</option><option value="125">125+ years</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 z-10 flex gap-3 border-t glass-bar px-5 py-4">
              <button
                type="button"
                onClick={clearFilters}
                className="flex-1 rounded-lg border border-slate-300/70 bg-white/55 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-white/80"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={close}
                className="flex-1 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                {busy ? 'Updating…' : `Show ${resultCount} ${resultCount === 1 ? 'property' : 'properties'}`}
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body)}
    </>
  );
}
