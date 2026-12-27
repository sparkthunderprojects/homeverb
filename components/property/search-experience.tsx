'use client';

import { FeaturedStrip } from '@/components/property/featured-strip';
import { useMemo, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Building2, X, Map as MapIcon, Home, ChevronRight } from 'lucide-react';
import { FilterPanel } from '@/components/property/filter-panel';
import { SearchBar, type Facets } from '@/components/property/search-bar';
import { NearbyAgents, type NearbyAgent } from '@/components/property/nearby-agents';
import { formatPoly, parsePoly } from '@/lib/property-utils';
import { SearchControls, SortSelect, type ViewMode } from '@/components/property/search-controls';
import { MapView, type MapProperty } from '@/components/property/map-view';
import { PropertyCard, type PropertyCardData } from '@/components/property/property-card';
import { PropertyCardCompact } from '@/components/property/property-card-compact';
import { SaveSearchButton } from '@/components/property/save-search';
import { CompareBarWrapper } from '@/components/property/compare-bar-wrapper';
import { QuickView } from '@/components/property/quick-view';
import { chipsFor, NL_KEYS, STEER_NOTICE, type NLParams } from '@/lib/nl-search';

const PAGE_SIZE = 20;

export function SearchExperience({
  properties,
  featured = [],
  totalCount,
  heading,
  nearbyAreas,
  listingType,
  radiusApplied,
  radiusMissed,
  facets,
  polygon,
  journey,
  agents,
  agentsLocation,
  jobsPanel,
}: {
  properties: PropertyCardData[];
  featured?: PropertyCardData[];
  totalCount: number;
  heading: string;
  nearbyAreas: string[];
  listingType: string;
  radiusApplied: boolean;
  radiusMissed: boolean;
  facets: Facets;
  polygon: [number, number][] | null;
  journey?: { label: string; place: string; status: 'on' | 'off' | 'place' | 'busy' } | null;
  agents: NearbyAgent[];
  agentsLocation: string;
  jobsPanel?: React.ReactNode;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [view, setView] = useState<ViewMode>(searchParams.get('view') === 'map' ? 'map' : 'list');
  const [mobilePane, setMobilePane] = useState<'list' | 'map'>('list');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [areaIds, setAreaIds] = useState<string[] | null>(null);
  const [page, setPage] = useState(1);
  const [quickId, setQuickId] = useState<string | null>(null);

  // lock page scroll while the full-screen map is open
  useEffect(() => {
    document.body.style.overflow = view === 'map' ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [view]);

  const polyKey = polygon ? formatPoly(polygon) : '';
  const stablePoly = useMemo(() => (polyKey ? parsePoly(polyKey) : null), [polyKey]);
  const onPolygon = (pts: [number, number][] | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (pts && pts.length >= 3) {
      // a drawn area replaces the place search
      params.set('poly', formatPoly(pts.slice(0, 60)));
      params.delete('location');
      params.delete('radius');
      params.delete('lat');
      params.delete('lng');
      for (const k of ['jt', 'jtm', 'jtt']) params.delete(k);
    } else {
      params.delete('poly');
      for (const k of ['jt', 'jtm', 'jtt']) params.delete(k);
    }
    router.push(`/properties?${params.toString()}`);
  };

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

  const featuredStrip = page === 1 ? <FeaturedStrip homes={featured} onQuickView={setQuickId} /> : null;
  const quick = <QuickView properties={visible} openId={quickId} onChange={setQuickId} />;

  const band = (
    <div className="bg-[#16282C] pb-56 pt-5">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-300">
          <Link href="/" aria-label="Home" className="hover:text-white"><Home className="h-3.5 w-3.5" /></Link>
          <ChevronRight className="h-3 w-3" />
          <span>{heading}</span>
        </nav>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white">{heading}</h1>
        <p className="mt-1 text-sm text-slate-300">{totalCount} {totalCount === 1 ? 'property' : 'properties'} found</p>
      </div>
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
            <SortSelect />
            <button
              type="button"
              onClick={() => setView('split')}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <MapIcon className="h-4 w-4" /> Map + list
            </button>
          </div>
          <SearchBar facets={facets} resultCount={totalCount} pinned={false} />
          <div className="relative flex-1">
            <MapView properties={mapProperties} highlightedId={hoveredId} onHover={setHoveredId} areaPolygon={stablePoly} areaKind={journey?.status === 'on' ? 'journey' : 'drawn'} onPolygon={onPolygon} agents={agents} />
          </div>
        </div>
        <CompareBarWrapper />
      </>
    );
  }

  const makeToolbar = (withFilters: boolean) => (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {withFilters && <FilterPanel resultCount={totalCount} />}
        <SaveSearchButton label={heading} />
        <div className="ml-1 text-sm text-slate-600">
          <span className="font-semibold text-slate-900">{visible.length}</span> of{' '}
          <span className="font-semibold text-slate-900">{totalCount}</span> properties
        </div>
      </div>
      <SearchControls view={view} onViewChange={setView} />
    </div>
  );

  const listToolbar = makeToolbar(false);

  const nlText = searchParams.get('nl');
  const nlChips = (() => {
    if (!nlText) return [] as string[];
    const np: Record<string, string> = {};
    for (const k of NL_KEYS) { const v = searchParams.get(k); if (v) np[k] = v; }
    return chipsFor(np as NLParams, searchParams.get('listing_type') === 'rent' ? 'rent' : 'sale');
  })();
  const notices = (
    <>
      {nlText && (
        <div className="mt-2 rounded-lg bg-teal-50 px-3 py-2 text-xs text-teal-900">
          <p><span className="font-semibold">You searched:</span> “{nlText}”{nlChips.length ? <> — we set: {nlChips.join(' · ')}.</> : null} Change any filter above to refine.</p>
          {searchParams.get('nln') && <p className="mt-1 text-slate-600">{STEER_NOTICE}</p>}
        </div>
      )}
      {journey && journey.status !== 'on' && (
        <p className="mt-2 text-xs text-amber-700">
          {journey.status === 'off' ? 'Journey time search is being switched on, so for now these results are not limited by travel time.'
            : journey.status === 'place' ? `We could not find “${journey.place}”. Try a full postcode, so these results are not limited by travel time.`
            : 'The journey time service is busy. Please try again in a minute. These results are not limited by travel time.'}{' '}
          <button type="button" onClick={() => onPolygon(null)} className="font-semibold underline">Clear</button>
        </p>
      )}
      {polygon && journey?.status === 'on' && (
        <p className="mt-2 text-xs text-teal-800">
          Showing homes within {journey.label}. Typical journey times, not live traffic.{' '}
          <button type="button" onClick={() => onPolygon(null)} className="font-semibold underline">Clear journey time</button>
        </p>
      )}
      {polygon && journey?.status !== 'on' && (
        <p className="mt-2 text-xs text-violet-800">
          Showing homes inside the area you drew on the map.{' '}
          <button type="button" onClick={() => onPolygon(null)} className="font-semibold underline">Clear area</button>
        </p>
      )}
      {radiusApplied && <p className="mt-2 text-xs text-slate-500">Showing homes within {searchParams.get('radius')} miles of {searchParams.get('location')}. Only listings with a map location are included.</p>}
      {radiusMissed && <p className="mt-2 text-xs text-amber-700">We couldn&apos;t find that location for a radius search, so we searched the text instead.</p>}
    </>
  );

  /* ---------- MAP + LIST: edge-to-edge ---------- */
  if (view === 'split') {
    return (
      <>
        <div className="flex h-[calc(100dvh-116px)] flex-col sm:h-[calc(100dvh-64px)]">
          <SearchBar facets={facets} resultCount={totalCount} pinned={false} />
          <div className="border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4">
            <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
              <h1 className="text-lg font-bold tracking-tight text-slate-900">{heading}</h1>
            </div>
            {listToolbar}
            {areaBanner && <div className="mt-2">{areaBanner}</div>}
            {notices}
          </div>
          {visible.length === 0 ? (
            <div className="flex-1 overflow-y-auto p-6">{empty}</div>
          ) : (
            <div className="flex min-h-0 flex-1">
              <div className={`${mobilePane === 'map' ? 'hidden' : 'block'} w-full overflow-y-auto bg-slate-50 p-3 lg:block lg:w-[44%] lg:max-w-[720px] lg:shrink-0 xl:w-[40%]`}>
                {featuredStrip}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
                  {visible.map((property) => (
                    <PropertyCardCompact key={property.id} property={property} highlighted={hoveredId === property.id} onHover={setHoveredId} onQuickView={setQuickId} />
                  ))}
                </div>
              </div>
              <div className={`${mobilePane === 'map' ? 'block' : 'hidden'} relative min-w-0 flex-1 lg:block`}>
                <MapView properties={mapProperties} highlightedId={hoveredId} onHover={setHoveredId} areaPolygon={stablePoly} areaKind={journey?.status === 'on' ? 'journey' : 'drawn'} onPolygon={onPolygon} agents={agents} />
              </div>
              <button
                type="button"
                onClick={() => setMobilePane((m) => (m === 'list' ? 'map' : 'list'))}
                className="fixed bottom-20 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#124E50] px-5 py-3 text-sm font-semibold text-white shadow-xl lg:hidden"
              >
                {mobilePane === 'list' ? 'Show map' : 'Show list'}
              </button>
            </div>
          )}
        </div>
        {quick}
        <CompareBarWrapper />
      </>
    );
  }

  /* ---------- GRID ---------- */
  if (view === 'grid') {
    return (
      <>
        <SearchBar facets={facets} resultCount={totalCount} />
        {band}
        <main className="relative mx-auto -mt-28 max-w-[1440px] px-4 pb-6 sm:px-6 lg:px-8">
          <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">{listToolbar}{notices}</div>
          {areaBanner}
          {visible.length === 0 ? (
            empty
          ) : (
            <>
              {featuredStrip}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {pageItems.map((property) => (
                  <PropertyCardCompact key={property.id} property={property} onQuickView={setQuickId} />
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-1">
                  <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Previous</button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <button key={n} onClick={() => setPage(n)} className={`h-9 w-9 rounded-lg text-sm font-medium ${n === page ? 'bg-[#124E50] text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{n}</button>
                  ))}
                  <button disabled={page === totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Next</button>
                </div>
              )}
            </>
          )}
          {agents.length > 0 && (
            <div className="mt-8 max-w-xl">
              <NearbyAgents agents={agents} location={agentsLocation} />
              {jobsPanel}
            </div>
          )}
        </main>
        {quick}
        <CompareBarWrapper />
      </>
    );
  }

  /* ---------- LIST ---------- */
  return (
    <>
      <SearchBar facets={facets} resultCount={totalCount} />
      {band}
      <main className="relative mx-auto -mt-28 max-w-[1440px] px-4 pb-6 sm:px-6 lg:px-8">
        <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">{listToolbar}{notices}</div>
        {areaBanner}

        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <div>
            {visible.length === 0 ? (
              empty
            ) : (
              <>
                {featuredStrip}
                <div className="flex flex-col gap-4">
                  {pageItems.map((property) => (
                    <PropertyCard key={property.id} property={property} onQuickView={setQuickId} />
                  ))}
                </div>
                {totalPages > 1 && (
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-1">
                    <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Previous</button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                      <button key={n} onClick={() => setPage(n)} className={`h-9 w-9 rounded-lg text-sm font-medium ${n === page ? 'bg-[#124E50] text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{n}</button>
                    ))}
                    <button disabled={page === totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Next</button>
                  </div>
                )}
              </>
            )}
          </div>

          <aside className="space-y-4">
            <NearbyAgents agents={agents} location={agentsLocation} />
              {jobsPanel}
            {listingType !== 'rent' && (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-semibold text-slate-900">What can you afford?</h3>
                <p className="mt-1 text-sm text-slate-500">Work out monthly payments and stamp duty before you view.</p>
                <Link href="/mortgage-calculator" className="mt-3 block rounded-lg bg-[#124E50] px-3 py-2 text-center text-sm font-semibold text-white hover:opacity-90">Mortgage calculator</Link>
                <Link href="/stamp-duty-calculator" className="mt-2 block rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">Stamp duty calculator</Link>
              </div>
            )}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="font-semibold text-slate-900">Quick searches</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-teal-800">
                {[
                  ['Chain free', 'chain_free=1'],
                  ['New homes', 'new_home=1'],
                  ['Reduced price', 'reduced=1'],
                  ['1 bedroom', 'bedrooms=1&max_bedrooms=1'],
                  ['2 bedrooms', 'bedrooms=2&max_bedrooms=2'],
                  ['3 bedrooms', 'bedrooms=3&max_bedrooms=3'],
                  ['4+ bedrooms', 'bedrooms=4'],
                  ['With a garden', 'keywords=garden'],
                  ['With parking', 'keywords=parking'],
                ].map(([l, q]) => (
                  <li key={l}><Link className="hover:underline" href={`/properties?${listingType ? `listing_type=${listingType}&` : ''}${q}`}>{l}</Link></li>
                ))}
              </ul>
            </div>
            {nearbyAreas.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-semibold text-slate-900">Nearby areas</h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {nearbyAreas.map((t) => (
                    <li key={t}><Link href={`/properties?${listingType ? `listing_type=${listingType}&` : ''}location=${encodeURIComponent(t)}`} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:border-teal-400 hover:bg-teal-50">{t}</Link></li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>

      </main>
      {quick}
      <CompareBarWrapper />
    </>
  );
}
