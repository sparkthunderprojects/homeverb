'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowDownWideNarrow, Search } from 'lucide-react';
import { PROPERTY_TYPES } from '@/lib/sold-utils';
import { AddressInput } from '@/components/sold/address-input';

export function SoldFilters({ big = false, searchOnly = false }: { big?: boolean; searchOnly?: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || '');
  useEffect(() => setQ(sp.get('q') || ''), [sp]);

  const push = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(sp.toString());
    mut(p);
    p.delete('page');
    const qs = p.toString();
    router.push(`/sold-prices${qs ? `?${qs}` : ''}`);
  };
  const setOrDel = (p: URLSearchParams, k: string, v: string) => (v ? p.set(k, v) : p.delete(k));
  const types = (sp.get('types') || '').split(',').filter(Boolean);
  const toggleType = (t: string) => push((p) => {
    const next = types.includes(t) ? types.filter((x) => x !== t) : [...types, t];
    setOrDel(p, 'types', next.join(','));
  });
  const sel = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-teal-600';
  const years = Array.from({ length: new Date().getFullYear() - 1994 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          push((p) => setOrDel(p, 'q', q.trim()));
        }}
        className={`flex items-center rounded-xl border border-slate-200 bg-white focus-within:border-teal-600 ${big ? 'max-w-2xl' : 'max-w-xl'}`}
      >
        <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" />
        <AddressInput value={q} onChange={setQ} placeholder="Postcode, town, or your address (e.g. 80 Russell Road Newbury)" className="w-full min-w-0 px-3 py-3 text-sm outline-none placeholder:text-slate-400" />
        <button className="rounded-r-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700">Search</button>
      </form>

      {!searchOnly && (
      <div className="flex flex-wrap items-center gap-2">
        {Object.entries(PROPERTY_TYPES).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => toggleType(k)}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${types.includes(k) ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400'}`}
          >
            {label}
          </button>
        ))}
        <select value={sp.get('min') || ''} onChange={(e) => push((p) => setOrDel(p, 'min', e.target.value))} aria-label="Minimum price" className={sel}>
          <option value="">Min price</option>
          {[50000, 100000, 150000, 200000, 300000, 400000, 500000, 750000, 1000000].map((n) => <option key={n} value={n}>£{n.toLocaleString()}</option>)}
        </select>
        <select value={sp.get('max') || ''} onChange={(e) => push((p) => setOrDel(p, 'max', e.target.value))} aria-label="Maximum price" className={sel}>
          <option value="">Max price</option>
          {[100000, 150000, 200000, 300000, 400000, 500000, 750000, 1000000, 2000000].map((n) => <option key={n} value={n}>£{n.toLocaleString()}</option>)}
        </select>
        <select value={sp.get('from') || ''} onChange={(e) => push((p) => setOrDel(p, 'from', e.target.value))} aria-label="Sold from" className={sel}>
          <option value="">Sold from</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={sp.get('to') || ''} onChange={(e) => push((p) => setOrDel(p, 'to', e.target.value))} aria-label="Sold to" className={sel}>
          <option value="">Sold to</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={sp.get('tenure') || ''} onChange={(e) => push((p) => setOrDel(p, 'tenure', e.target.value))} aria-label="Tenure" className={sel}>
          <option value="">Any tenure</option>
          <option value="freehold">Freehold</option>
          <option value="leasehold">Leasehold</option>
        </select>
        <select value={sp.get('new') || ''} onChange={(e) => push((p) => setOrDel(p, 'new', e.target.value))} aria-label="New build" className={sel}>
          <option value="">New and existing</option>
          <option value="1">New build only</option>
          <option value="0">Existing homes only</option>
        </select>
        <div className="flex items-center gap-2">
          <ArrowDownWideNarrow className="h-4 w-4 text-slate-400" />
          <select value={sp.get('sort') || 'date_desc'} onChange={(e) => push((p) => setOrDel(p, 'sort', e.target.value === 'date_desc' ? '' : e.target.value))} aria-label="Sort" className={sel}>
            <option value="date_desc">Most recent</option>
            <option value="date_asc">Oldest</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="price_asc">Price: Low to High</option>
          </select>
        </div>
      </div>
      )}
    </div>
  );
}
