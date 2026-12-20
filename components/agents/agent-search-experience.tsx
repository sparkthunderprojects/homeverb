'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Columns2, LayoutGrid, List, Map as MapIcon, Store, X } from 'lucide-react';
import { AgentSearchBar } from '@/components/agents/agent-search-bar';
import { AgencyCard } from '@/components/agents/agency-card';
import { AgencyMapView } from '@/components/agents/agency-map-view';
import type { Agency } from '@/lib/agency-utils';

type View = 'list' | 'grid' | 'split' | 'map';
const PAGE_SIZE = 20;
const SPLIT_STEP = 40;

export function AgentSearchExperience({
  agencies,
  total,
  heading,
  topCities,
  hasCenter,
  radiusMissed,
  initialView = 'list',
}: {
  agencies: Agency[];
  total: number;
  heading: string;
  topCities: [string, number][];
  hasCenter: boolean;
  radiusMissed: boolean;
  initialView?: View;
}) {
  const sp = useSearchParams();
  const [view, setView] = useState<View>(initialView);
  const [mobilePane, setMobilePane] = useState<'list' | 'map'>('list');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [areaIds, setAreaIds] = useState<string[] | null>(null);
  const [page, setPage] = useState(1);
  const [splitCount, setSplitCount] = useState(SPLIT_STEP);

  useEffect(() => {
    document.body.style.overflow = view === 'map' ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [view]);
  useEffect(() => {
    setPage(1);
    setSplitCount(SPLIT_STEP);
    setAreaIds(null);
  }, [agencies]);

  const visible = useMemo(() => {
    if (!areaIds) return agencies;
    const s = new Set(areaIds);
    return agencies.filter((a) => s.has(a.id));
  }, [agencies, areaIds]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const pageItems = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const city = sp.get('city') || '';
  const q = sp.get('q') || '';
  const filtered = Boolean(q || city || sp.get('claimed') || sp.get('listings'));

  const viewToggle = (
    <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
      {([
        ['list', 'List', List],
        ['grid', 'Grid', LayoutGrid],
        ['split', 'Map + list', Columns2],
        ['map', 'Full map', MapIcon],
      ] as const).map(([v, label, Icon]) => (
        <button key={v} type="button" onClick={() => setView(v)} aria-label={label} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${view === v ? 'bg-[#124E50] text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
          <Icon className="h-4 w-4" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );

  const count = (
    <p className="text-sm text-slate-600">
      <span className="font-semibold text-slate-900">{visible.length.toLocaleString()}</span>
      {total > agencies.length ? <> of <span className="font-semibold text-slate-900">{total.toLocaleString()}</span></> : null} estate agents
    </p>
  );

  const notices = radiusMissed && <p className="mt-2 text-xs text-amber-700">We couldn&apos;t find that place for a radius search, so we searched the text instead.</p>;
  const areaBanner = areaIds && (
    <div className="mt-2 rounded-lg bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
      {visible.length} {visible.length === 1 ? 'agent' : 'agents'} in your drawn area
    </div>
  );

  const empty = (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-center">
      <Store className="mb-3 h-12 w-12 text-slate-300" />
      <h3 className="text-lg font-medium text-slate-900">No estate agents found</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">Try a different town or postcode, or widen the radius.</p>
      <div className="mt-4 flex gap-2">
        <Link href="/estate-agents" className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-medium text-white hover:opacity-90">Clear all filters</Link>
        <Link href="/dashboard/signup" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Add your agency</Link>
      </div>
    </div>
  );

  /* ---------- FULL MAP ---------- */
  if (view === 'map') {
    return (
      <div className="fixed inset-0 z-[60] flex flex-col bg-white">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 shadow-sm">
          <button type="button" onClick={() => setView('list')} aria-label="Close map" className="rounded-full p-2 text-slate-700 hover:bg-slate-100"><X className="h-5 w-5" /></button>
          <div className="mr-2 text-sm"><span className="font-bold text-slate-900">Estate agents</span> <span className="text-slate-500">{visible.length.toLocaleString()}{total > agencies.length ? ` of ${total.toLocaleString()}` : ''}</span></div>
          <AgentSearchBar hasCenter={hasCenter} compact />
          <button type="button" onClick={() => setView('split')} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
            <MapIcon className="h-4 w-4" /> Map + list
          </button>
        </div>
        <div className="relative flex-1">
          <AgencyMapView agencies={agencies} highlightedId={hoveredId} onHover={setHoveredId} onAreaChange={setAreaIds} />
        </div>
      </div>
    );
  }

  /* ---------- MAP + LIST: edge-to-edge ---------- */
  if (view === 'split') {
    return (
      <div className="flex h-[calc(100dvh-116px)] flex-col sm:h-[calc(100dvh-64px)]">
        <div className="border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4">
          <h1 className="mb-2 text-lg font-bold tracking-tight text-slate-900">{heading}</h1>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <AgentSearchBar hasCenter={hasCenter} compact />
              {count}
            </div>
            {viewToggle}
          </div>
          {areaBanner}
          {notices}
        </div>
        {visible.length === 0 ? (
          <div className="flex-1 overflow-y-auto p-6">{empty}</div>
        ) : (
          <div className="flex min-h-0 flex-1">
            <div className={`${mobilePane === 'map' ? 'hidden' : 'block'} w-full overflow-y-auto bg-slate-50 p-3 lg:block lg:w-[44%] lg:max-w-[720px] lg:shrink-0 xl:w-[40%]`}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
                {visible.slice(0, splitCount).map((a) => (
                  <AgencyCard key={a.id} a={a} variant="compact" highlighted={hoveredId === a.id} onHover={setHoveredId} />
                ))}
              </div>
              {visible.length > splitCount && (
                <button type="button" onClick={() => setSplitCount((c) => c + SPLIT_STEP)} className="mt-3 w-full rounded-lg border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  Show more ({visible.length - splitCount} left)
                </button>
              )}
            </div>
            <div className={`${mobilePane === 'map' ? 'block' : 'hidden'} relative min-w-0 flex-1 lg:block`}>
              <AgencyMapView agencies={agencies} highlightedId={hoveredId} onHover={setHoveredId} onAreaChange={setAreaIds} />
            </div>
            <button type="button" onClick={() => setMobilePane((m) => (m === 'list' ? 'map' : 'list'))} className="fixed bottom-20 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#124E50] px-5 py-3 text-sm font-semibold text-white shadow-xl lg:hidden">
              {mobilePane === 'list' ? 'Show map' : 'Show list'}
            </button>
          </div>
        )}
      </div>
    );
  }

  /* ---------- GRID ---------- */
  if (view === 'grid') {
    return (
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <h1 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">{heading}</h1>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <AgentSearchBar hasCenter={hasCenter} />
          {viewToggle}
        </div>
        <div className="mb-4">{count}{notices}{areaBanner}</div>
        {visible.length === 0 ? (
          empty
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pageItems.map((a) => (
                <AgencyCard key={a.id} a={a} variant="compact" />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-1">
                <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Previous</button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 2)
                  .map((n, i, arr) => (
                    <span key={n} className="flex items-center gap-1">
                      {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
                      <button onClick={() => setPage(n)} className={`h-9 w-9 rounded-lg text-sm font-medium ${n === page ? 'bg-[#124E50] text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{n}</button>
                    </span>
                  ))}
                <button disabled={page === totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Next</button>
              </div>
            )}
          </>
        )}
      </main>
    );
  }

  /* ---------- LIST ---------- */
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">{heading}</h1>
      <p className="mb-4 text-sm text-slate-500">Search by agency name, town or postcode. Agents can claim their branch and list properties on Homeverb.</p>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <AgentSearchBar hasCenter={hasCenter} />
        </div>
        {viewToggle}
      </div>
      <div className="mb-4">{count}{notices}{areaBanner}</div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          {visible.length === 0 ? (
            empty
          ) : (
            <>
              <div className="flex flex-col gap-4">
                {pageItems.map((a) => (
                  <AgencyCard key={a.id} a={a} />
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-1">
                  <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Previous</button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 2)
                    .map((n, i, arr) => (
                      <span key={n} className="flex items-center gap-1">
                        {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
                        <button onClick={() => setPage(n)} className={`h-9 w-9 rounded-lg text-sm font-medium ${n === page ? 'bg-[#124E50] text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{n}</button>
                      </span>
                    ))}
                  <button disabled={page === totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Next</button>
                </div>
              )}
            </>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold text-slate-900">Are you an estate agent?</h3>
            <p className="mt-1 text-sm text-slate-500">Find your agency and claim it, or add it if it isn&apos;t listed. Then list your properties on Homeverb.</p>
            <Link href="/dashboard/signup" className="mt-3 block rounded-lg bg-[#124E50] px-3 py-2 text-center text-sm font-semibold text-white hover:opacity-90">Claim or add your agency</Link>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold text-slate-900">Quick searches</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-teal-800">
              <li><Link className="hover:underline" href="/estate-agents?claimed=1">Agents on Homeverb</Link></li>
              <li><Link className="hover:underline" href="/estate-agents?listings=1&sort=listings">Agents with the most listings</Link></li>
              <li><Link className="hover:underline" href="/estate-agents?sort=name">All agents A–Z</Link></li>
            </ul>
          </div>
          {topCities.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="font-semibold text-slate-900">Popular areas</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {topCities.map(([c]) => (
                  <li key={c}>
                    <Link href={`/estate-agents?city=${encodeURIComponent(c)}`} className={`rounded-full border px-2.5 py-1 text-xs ${city.toLowerCase() === c.toLowerCase() ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 text-slate-700 hover:border-teal-400 hover:bg-teal-50'}`}>{c}</Link>
                  </li>
                ))}
              </ul>
              {filtered && <Link href="/estate-agents" className="mt-3 inline-block text-xs font-medium text-teal-700 hover:underline">Clear all filters</Link>}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
