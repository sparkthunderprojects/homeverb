'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { X, SlidersHorizontal } from 'lucide-react';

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
  new_home: boolean;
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
  new_home: false,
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
      new_home: searchParams.get('new_home') === '1',
      reduced: searchParams.get('reduced') === '1',
      open_house: searchParams.get('open_house') === '1',
      complete: searchParams.get('complete') === '1',
      no_ground_rent: searchParams.get('no_ground_rent') === '1',
      min_lease: searchParams.get('min_lease') || '',
    };
  }, [searchParams]);

  const [draft, setDraft] = useState<FilterState>(current);

  // Sync draft state only when underlying search params change or panel opens
  useEffect(() => {
    setDraft(current);
  }, [current, open]);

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

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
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
    if (filters.new_home) params.set('new_home', '1');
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

  const applyFilters = () => {
    router.push(buildUrl(draft));
    setOpen(false);
  };

  const clearFilters = () => {
    setDraft(defaultFilters);
    router.push('/properties');
    setOpen(false);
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
    current.new_home ||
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
    current.new_home ? 'n' : '',
    current.reduced ? 'r' : '',
    current.open_house ? 'o' : '',
    current.complete ? 'p' : '',
    current.no_ground_rent ? 'g' : '',
    current.min_lease,
  ].filter(Boolean).length;

  const togglePropertyType = (value: string) => {
    setDraft((prev) => {
      const types = prev.property_types.includes(value)
        ? prev.property_types.filter((t) => t !== value)
        : [...prev.property_types, value];
      return { ...prev, property_types: types };
    });
  };

  const selectPriceRange = (range: { min: string; max: string }) => {
    setDraft((prev) => {
      const isSelected = prev.min_price === range.min && prev.max_price === range.max;
      return {
        ...prev,
        min_price: isSelected ? '' : range.min,
        max_price: isSelected ? '' : range.max,
      };
    });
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

      {/* Slide-over Drawer Wrapper */}
      <div className={`fixed inset-0 z-[100] ${open ? 'pointer-events-auto' : 'pointer-events-none'}`}>
        {/* Backdrop */}
        <div
          className={`fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-300 ${
            open ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />

        {/* Panel Container */}
        <div
          className={`fixed inset-y-0 left-0 flex w-full max-w-md transform bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Search filters"
        >
          <div className="flex h-full w-full flex-col overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Filters</h2>
                <p className="text-xs text-slate-500">
                  {resultCount} {resultCount === 1 ? 'property' : 'properties'} matching
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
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
                      onClick={() => setDraft((prev) => ({ ...prev, listing_type: opt.value }))}
                      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        draft.listing_type === opt.value
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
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
                  onChange={(e) => setDraft((prev) => ({ ...prev, location: e.target.value }))}
                  placeholder="Town, city, postcode or area"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
                />
              </div>

              {/* Property type */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Property type</label>
                <div className="grid grid-cols-2 gap-2">
                  {propertyTypeOptions.map((t) => (
                    <label
                      key={t.value}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm transition hover:border-slate-300"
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
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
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
                      onChange={(e) => setDraft((prev) => ({ ...prev, min_bedrooms: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-teal-600"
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
                      onChange={(e) => setDraft((prev) => ({ ...prev, max_bedrooms: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-teal-600"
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
                  onChange={(e) => setDraft((prev) => ({ ...prev, radius: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                >
                  <option value="">This area only</option>
                  {['0.25', '0.5', '1', '3', '5', '10', '15', '20', '30', '40'].map((r) => (
                    <option key={r} value={r}>Within {r} {r === '1' ? 'mile' : 'miles'}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-500">Needs a town or postcode in Location.</p>
              </div>

              {/* Keywords */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Keywords</label>
                <input
                  type="text"
                  value={draft.keywords}
                  onChange={(e) => setDraft((prev) => ({ ...prev, keywords: e.target.value }))}
                  placeholder="e.g. garden, parking, balcony"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
                <p className="mt-1 text-xs text-slate-500">Comma separated, up to 3. Homes must mention all of them.</p>
              </div>

              {/* Tenure */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900">Tenure</label>
                <div className="flex gap-2">
                  {[['', 'Any'], ['freehold', 'Freehold'], ['leasehold', 'Leasehold']].map(([v, l]) => (
                    <button
                      type="button"
                      key={v}
                      onClick={() => setDraft((prev) => ({ ...prev, tenure: v }))}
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
                  {([['chain_free', 'Chain free'], ['new_home', 'New homes'], ['reduced', 'Reduced price'], ['open_house', 'Open house coming up'], ['complete', 'Complete listings only (size, EPC, tenure, council tax)'], ['no_ground_rent', 'No ground rent']] as const).map(([k, l]) => (
                    <label key={k} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={draft[k]}
                        onChange={(e) => setDraft((prev) => ({ ...prev, [k]: e.target.checked }))}
                        className="h-4 w-4 rounded border-slate-300 text-teal-600"
                      />
                      {l}
                    </label>
                  ))}
                </div>
                <label className="mt-3 block text-xs font-medium text-slate-600">Minimum lease remaining
                  <select value={draft.min_lease} onChange={(e) => setDraft((prev) => ({ ...prev, min_lease: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    <option value="">Any</option><option value="80">80+ years</option><option value="99">99+ years</option><option value="125">125+ years</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 z-10 flex gap-3 border-t border-slate-200 bg-white px-5 py-4">
              <button
                type="button"
                onClick={clearFilters}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={applyFilters}
                className="flex-1 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}