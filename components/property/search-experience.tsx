'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Building2, X, Map as MapIcon } from 'lucide-react';
import { FilterPanel } from '@/components/property/filter-panel';
import { SearchControls, SortSelect, type ViewMode } from '@/components/property/search-controls';
import { MapView, type MapProperty } from '@/components/property/map-view';
import { PropertyCard, type PropertyCardData } from '@/components/property/property-card';
import { PropertyCardCompact } from '@/components/property/property-card-compact';
import { CompareBarWrapper } from '@/components/property/compare-bar-wrapper';

const PAGE_SIZE = 20;

export function SearchExperience({
  properties,
  totalCount,
}: {
  properties: PropertyCardData[];
  totalCount: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [view, setView] = useState<ViewMode>('list');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [areaIds, setAreaIds] = useState<string[] | null>(null);
  const [page, setPage] = useState(1);

  // lock page scroll while the full-screen map is open
  useEffect(() => {
    document.body.style.overflow = view === 'map' ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [view]);

  const visible = useMemo(() => {
    if (!areaIds) return properties;
    const s = new Set(areaIds);
    return properties.filter((p) => s.has(p.id));
  }, [properties, areaIds]);

  const mapProperties: MapProperty[] = useMemo(
    () =>
      properties.map((p) => ({
        id: p.id,
        title: p.title,
        price: p.price,
        display_price: p.display_price,
        listing_type: p.listing_type,
        status: p.status,
        property_type: p.property_type,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        town: p.town,
        postcode: p.postcode,
        address_line_1: p.address_line_1,
        latitude: p.latitude ?? null,
        longitude: p.longitude ?? null,
        images: p.images,
      })),
    [properties],
  );

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const pageItems = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => setPage(1), [properties, areaIds]);

  const setMaxPrice = (v: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (v) params.set('max_price', v);
    else params.delete('max_price');
    router.push(`/properties?${params.toString()}`);
  };
  const isRent = searchParams.get('listing_type') === 'rent';
  const priceOptions = isRent
    ? [500, 750, 1000, 1500, 2000, 3000]
    : [100000, 200000, 300000, 400000, 500000, 750000, 1000000];

  const empty = (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-center">
      <Building2 className="mb-3 h-12 w-12 text-slate-300" />
      <h3 className="text-lg font-medium text-slate-900">No properties found</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">
        Try adjusting your search filters or expanding your price range to see more results.
      </p>
      <Link href="/properties" className="mt-4 rounded-lg bg-[#124E50] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90">
        Clear all filters
      </Link>
    </div>
  );

  const areaBanner = areaIds && (
    <div className="mb-3 flex items-center justify-between rounded-lg bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
      <span>
        {visible.length} {visible.length === 1 ? 'property' : 'properties'} in your drawn area
      </span>
    </div>
  );

  /* ---------- FULL MAP ---------- */
  if (view === 'map') {
    return (
      <>
        <div className="fixed inset-0 z-[60] flex flex-col bg-white">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 shadow-sm">
            <button type="button" onClick={() => setView('list')} aria-label="Close map" className="rounded-full p-2 text-slate-700 hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
            <div className="mr-2 text-sm">
              <span className="font-bold text-slate-900">Properties</span>{' '}
              <span className="text-slate-500">
                {visible.length} of {totalCount}
              </span>
            </div>
            <FilterPanel resultCount={totalCount} />
            <select
              value={searchParams.get('max_price') || ''}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none"
            >
              <option value="">Max price</option>
              {priceOptions.map((p) => (
                <option key={p} value={p}>
                  £{p.toLocaleString()}
                </option>
              ))}
            </select>
            <SortSelect />
            <button
              type="button"
              onClick={() => setView('split')}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <MapIcon className="h-4 w-4" /> Map + list
            </button>
          </div>
          <div className="relative flex-1">
            <MapView properties={mapProperties} highlightedId={hoveredId} onHover={setHoveredId} onAreaChange={setAreaIds} />
          </div>
        </div>
        <CompareBarWrapper />
      </>
    );
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <FilterPanel resultCount={totalCount} />
        <SearchControls view={view} onViewChange={setView} />
      </div>

      <div className="mb-4 text-sm text-slate-600">
        <span className="font-semibold text-slate-900">{visible.length}</span> of{' '}
        <span className="font-semibold text-slate-900">{totalCount}</span> properties
      </div>
      {areaBanner}

      {visible.length === 0 ? (
        empty
      ) : view === 'split' ? (
        <div className="flex h-[calc(100vh-250px)] min-h-[560px] gap-4">
          <div className="w-full overflow-y-auto lg:w-[40%] lg:shrink-0">
            <div className="flex flex-col gap-3 pb-4 pr-1">
              {visible.map((property) => (
                <PropertyCardCompact key={property.id} property={property} highlighted={hoveredId === property.id} onHover={setHoveredId} />
              ))}
            </div>
          </div>
          <div className="hidden flex-1 overflow-hidden rounded-xl border border-slate-200 lg:block">
            <MapView properties={mapProperties} highlightedId={hoveredId} onHover={setHoveredId} onAreaChange={setAreaIds} />
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {pageItems.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-1">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setPage(n)}
                  className={`h-9 w-9 rounded-lg text-sm font-medium ${n === page ? 'bg-[#124E50] text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
                >
                  {n}
                </button>
              ))}
              <button disabled={page === totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">
                Next
              </button>
            </div>
          )}
        </>
      )}

      <CompareBarWrapper />
    </>
  );
}
