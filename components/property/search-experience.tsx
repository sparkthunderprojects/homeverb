'use client';

import { useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { FilterPanel } from '@/components/property/filter-panel';
import { SearchControls, type ViewMode } from '@/components/property/search-controls';
import { MapView, type MapProperty } from '@/components/property/map-view';
import { PropertyCard, type PropertyCardData } from '@/components/property/property-card';
import { PropertyCardCompact } from '@/components/property/property-card-compact';
import { SplitMapPanel } from '@/components/property/split-map-panel';
import { CompareBarWrapper } from '@/components/property/compare-bar-wrapper';
import { Building2 } from 'lucide-react';

function buildPaginationUrl(page: number, currentParams: ReturnType<typeof useSearchParams>) {
  const params = new URLSearchParams(currentParams ? currentParams.toString() : '');
  params.set('page', page.toString());
  return `?${params.toString()}`;
}

export function SearchExperience({
  properties,
  totalCount,
  hasMore,
  currentPage,
  totalPages,
}: {
  properties: PropertyCardData[];
  totalCount: number;
  hasMore: boolean;
  currentPage: number;
  totalPages: number;
}) {
  const [view, setView] = useState<ViewMode>('list');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const searchParams = useSearchParams();

  const mapProperties: MapProperty[] = useMemo(() => {
    return properties.map((p) => ({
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
    }));
  }, [properties]);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FilterPanel resultCount={totalCount} />
        </div>
        <SearchControls view={view} onViewChange={setView} />
      </div>

      <div className="mb-4 text-sm text-slate-600">
        Showing <span className="font-semibold text-slate-900">{properties.length}</span> of{' '}
        <span className="font-semibold text-slate-900">{totalCount}</span> properties
      </div>

      {properties.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-center">
          <Building2 className="mb-3 h-12 w-12 text-slate-300" />
          <h3 className="text-lg font-medium text-slate-900">No properties found</h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Try adjusting your search filters or expanding your price range to see more results.
          </p>
          <Link
            href="/properties"
            className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700"
          >
            Clear all filters
          </Link>
        </div>
      ) : view === 'map' ? (
        /* Full-screen map mode */
        <div className="h-[calc(100vh-200px)] w-full min-h-[600px]">
          <MapView properties={mapProperties} />
        </div>
      ) : view === 'split' ? (
        /* Asymmetric 35% / 65% split mode */
        <div className="flex h-[calc(100vh-220px)] min-h-[600px] gap-4">
          <div className="w-full overflow-y-auto lg:w-[35%] lg:shrink-0">
            <div className="flex flex-col gap-4 pb-4 pr-1">
              {properties.map((property) => (
                <PropertyCardCompact
                  key={property.id}
                  property={property}
                  highlighted={hoveredId === property.id}
                  onHover={setHoveredId}
                />
              ))}
            </div>
          </div>
          <div className="hidden flex-1 lg:block lg:w-[65%]">
            <SplitMapPanel
              properties={mapProperties}
              highlightedId={hoveredId}
              onHoverPin={setHoveredId}
              onSwitchToList={() => setView('list')}
            />
          </div>
        </div>
      ) : (
        /* Standard List view using primary PropertyCard */
        <div className="flex flex-col gap-4">
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
          {currentPage > 1 && (
            <Link
              href={buildPaginationUrl(currentPage - 1, searchParams)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Previous
            </Link>
          )}

          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <Link
                key={page}
                href={buildPaginationUrl(page, searchParams)}
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-medium transition ${
                  page === currentPage
                    ? 'bg-teal-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {page}
              </Link>
            ))}
          </div>

          {currentPage < totalPages && (
            <Link
              href={buildPaginationUrl(currentPage + 1, searchParams)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Next
            </Link>
          )}
        </div>
      )}

      {/* Sticky bottom property comparison tray */}
      <CompareBarWrapper />
    </>
  );
}