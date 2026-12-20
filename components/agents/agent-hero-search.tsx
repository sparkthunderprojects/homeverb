'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

export function AgentHeroSearch() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [radius, setRadius] = useState('');
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (q.trim() && radius) p.set('radius', radius);
    if (!q.trim()) p.set('all', '1');
    router.push(`/estate-agents?${p.toString()}`);
  };
  return (
    <form onSubmit={go} className="mx-auto flex max-w-3xl flex-col gap-3 rounded-2xl bg-white p-3 text-left shadow-2xl shadow-slate-900/25 ring-1 ring-slate-200 sm:flex-row">
      <div className="relative min-w-[12rem] flex-1">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Agent name, town or postcode" aria-label="Search estate agents" className="w-full rounded-xl border border-slate-200 py-3 pl-12 pr-4 text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10" />
      </div>
      <select value={radius} onChange={(e) => setRadius(e.target.value)} aria-label="Radius" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-teal-600">
        <option value="">This area only</option>
        {[1, 3, 5, 10, 15, 25].map((r) => <option key={r} value={r}>Within {r} {r === 1 ? 'mile' : 'miles'}</option>)}
      </select>
      <button className="rounded-xl bg-teal-600 px-8 py-3 font-semibold text-white shadow-md transition hover:bg-teal-700 active:scale-[0.99]">Find agents</button>
    </form>
  );
}
