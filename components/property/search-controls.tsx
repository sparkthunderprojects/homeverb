'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { ArrowDownWideNarrow, Map as MapIcon, List, Columns2 } from 'lucide-react';

export type ViewMode = 'list' | 'map' | 'split';

export function SearchControls({
  view,
  onViewChange,
}: {
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSort = searchParams.get('sort') || 'newest';

  const updateSort = useCallback(
    (sort: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (sort === 'newest') {
        params.delete('sort');
      } else {
        params.set('sort', sort);
      }
      const qs = params.toString();
      router.push(`/properties${qs ? `?${qs}` : ''}`);
    },
    [router, searchParams],
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {/* View toggle */}
      <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
        <button
          onClick={() => onViewChange('list')}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
            view === 'list' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
          aria-label="List view"
        >
          <List className="h-4 w-4" />
          <span className="hidden sm:inline">List</span>
        </button>
        <button
          onClick={() => onViewChange('split')}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
            view === 'split' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
          aria-label="Split view"
        >
          <Columns2 className="h-4 w-4" />
          <span className="hidden sm:inline">Split</span>
        </button>
        <button
          onClick={() => onViewChange('map')}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
            view === 'map' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
          aria-label="Map view"
        >
          <MapIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Map</span>
        </button>
      </div>

      {/* Sort dropdown */}
      <div className="flex items-center gap-2">
        <ArrowDownWideNarrow className="h-4 w-4 text-slate-400" />
        <select
          value={currentSort}
          onChange={(e) => updateSort(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-600"
        >
          <option value="newest">Most recent</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>
    </div>
  );
}
