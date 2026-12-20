'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowDownWideNarrow, Search } from 'lucide-react';

export function AgentSearchBar({ hasCenter, className = '', compact = false }: { hasCenter: boolean; className?: string; compact?: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || '');
  useEffect(() => setQ(sp.get('q') || ''), [sp]);

  const push = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(sp.toString());
    mut(p);
    p.delete('page');
    const qs = p.toString();
    router.push(`/estate-agents${qs ? `?${qs}` : ''}`);
  };
  const setOrDel = (p: URLSearchParams, k: string, v: string) => (v ? p.set(k, v) : p.delete(k));

  const radius = sp.get('radius') || '';
  const sort = sp.get('sort') || (hasCenter ? 'nearest' : 'best');
  const sel = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-teal-600';

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          push((p) => setOrDel(p, 'q', q.trim()));
        }}
        className={`flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-teal-600 ${compact ? 'w-56' : 'w-full sm:w-80'}`}
      >
        <Search className="ml-3 h-4 w-4 shrink-0 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Agent name, town or postcode" aria-label="Search estate agents" className="min-w-0 flex-1 px-2 py-2 text-sm outline-none placeholder:text-slate-400" />
        <button className="bg-[#124E50] px-3 py-2 text-sm font-semibold text-white hover:opacity-90">Search</button>
      </form>
      <select value={radius} onChange={(e) => push((p) => setOrDel(p, 'radius', e.target.value))} aria-label="Radius" className={sel} title="Needs a town or postcode in the search box">
        <option value="">This area only</option>
        {[1, 3, 5, 10, 15, 25].map((r) => (
          <option key={r} value={r}>Within {r} {r === 1 ? 'mile' : 'miles'}</option>
        ))}
      </select>
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
        <input type="checkbox" checked={sp.get('claimed') === '1'} onChange={(e) => push((p) => setOrDel(p, 'claimed', e.target.checked ? '1' : ''))} className="accent-teal-700" />
        On Homeverb
      </label>
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
        <input type="checkbox" checked={sp.get('listings') === '1'} onChange={(e) => push((p) => setOrDel(p, 'listings', e.target.checked ? '1' : ''))} className="accent-teal-700" />
        Has listings
      </label>
      <div className="flex items-center gap-2">
        <ArrowDownWideNarrow className="h-4 w-4 text-slate-400" />
        <select value={sort} onChange={(e) => push((p) => setOrDel(p, 'sort', e.target.value === (hasCenter ? 'nearest' : 'best') ? '' : e.target.value))} aria-label="Sort" className={sel}>
          <option value="best">Best match</option>
          {hasCenter && <option value="nearest">Nearest</option>}
          <option value="name">Name A–Z</option>
          <option value="listings">Most listings</option>
        </select>
      </div>
    </div>
  );
}
