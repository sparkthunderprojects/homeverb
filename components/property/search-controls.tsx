'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { PriceModeToggle } from '@/components/property/price-mode';
import { BudgetControl } from '@/components/property/budget';
import { useCallback } from 'react';
import { ArrowDownWideNarrow, Map as MapIcon, List, Columns2, LayoutGrid } from 'lucide-react';

export type ViewMode = 'list' | 'grid' | 'map' | 'split';

export function useSortControl() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSort = searchParams.get('sort') || 'newest';
  const updateSort = useCallback(
    (sort: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (sort === 'newest') params.delete('sort');
      else params.set('sort', sort);
      const qs = params.toString();
      router.push(`/properties${qs ? `?${qs}` : ''}`);
    },
    [router, searchParams],
  );
  return { currentSort, updateSort };
}

export function SortSelect({ className = '' }: { className?: string }) {
  const { currentSort, updateSort } = useSortControl();
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <ArrowDownWideNarrow className="h-4 w-4 text-slate-400" />
      <select
        value={currentSort}
        onChange={(e) => updateSort(e.target.value)}
        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-600"
      >
        <option value="newest">Most recent</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
        <option value="oldest">Oldest listed</option>
        <option value="reduced">Most reduced</option>
      </select>
    </div>
  );
}

export function SearchControls({
  view,
  onViewChange,
}: {
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
}) {
  const item = (v: ViewMode, label: string, Icon: typeof List) => (
    <button
      type="button"
      onClick={() => onViewChange(v)}
      aria-label={label}
      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
        view === v ? 'bg-[#124E50] text-white' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <Icon className="h-4 w-4" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
        {item('list', 'List', List)}
        {item('grid', 'Grid', LayoutGrid)}
        {item('split', 'Map + list', Columns2)}
        {item('map', 'Full map', MapIcon)}
      </div>
      <div className="flex items-center gap-2">
        <PriceModeToggle />
        <BudgetControl />
        <SortSelect />
      </div>
    </div>
  );
}
