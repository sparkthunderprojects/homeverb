'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

export function HeroSearch() {
  const router = useRouter();
  const [mode, setMode] = useState<'sale' | 'rent' | 'sold'>('sale');
  const [location, setLocation] = useState('');
  const [beds, setBeds] = useState('');
  const [max, setMax] = useState('');

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'sold') {
      const q = location.trim();
      router.push(q ? `/sold-prices?q=${encodeURIComponent(q)}` : '/sold-prices');
      return;
    }
    const p = new URLSearchParams({ listing_type: mode });
    if (location.trim()) p.set('location', location.trim());
    if (beds) p.set('bedrooms', beds);
    if (max) p.set('max_price', max);
    router.push(`/properties?${p.toString()}`);
  };
  const prices = mode === 'sale' ? [150000, 250000, 400000, 600000, 1000000] : [750, 1000, 1500, 2000, 3000];
  const tab = (m: 'sale' | 'rent' | 'sold', l: string) => (
    <button type="button" onClick={() => { setMode(m); setMax(''); }} className={`flex-1 rounded-t-xl px-5 py-2.5 text-sm font-semibold transition sm:flex-none ${mode === m ? 'bg-white text-[#124E50]' : 'bg-white/10 text-white hover:bg-white/20'}`}>{l}</button>
  );
  const sel = 'rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-teal-600';
  return (
    <div className="mx-auto mt-8 max-w-3xl text-left">
      <div className="flex gap-1">{tab('sale', 'Buy')}{tab('rent', 'Rent')}{tab('sold', 'Sold prices')}</div>
      <form onSubmit={go} className="flex flex-col gap-3 rounded-b-2xl rounded-tr-2xl bg-white p-3 shadow-xl shadow-slate-900/20 sm:flex-row sm:flex-wrap">
        <div className="relative min-w-[12rem] flex-1">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder={mode === 'sold' ? 'Postcode, street or town, e.g. BL4 7NS' : "Town, postcode, or '3 bed house in Leeds under £350k'"} aria-label="Location" className="w-full rounded-xl border border-slate-200 py-3 pl-12 pr-4 text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10" />
        </div>
        {mode !== 'sold' && (
          <>
            <select value={beds} onChange={(e) => setBeds(e.target.value)} aria-label="Minimum bedrooms" className={sel}>
              <option value="">Any beds</option>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+ beds</option>)}
            </select>
            <select value={max} onChange={(e) => setMax(e.target.value)} aria-label="Maximum price" className={sel}>
              <option value="">Any price</option>
              {prices.map((p) => <option key={p} value={p}>Up to £{p.toLocaleString()}</option>)}
            </select>
          </>
        )}
        <button className="rounded-xl bg-teal-600 px-8 py-3 font-semibold text-white shadow-md transition hover:bg-teal-700 active:scale-[0.99]">{mode === 'sold' ? 'Search sold prices' : 'Search'}</button>
      </form>
    </div>
  );
}
