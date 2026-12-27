'use client';

import { useMemo, useState } from 'react';
import { PropertyCard, type PropertyCardData } from '@/components/property/property-card';

type Tab = 'sale' | 'rent';

/** Tabs, search, bedrooms and sort for an agency's properties. Completed ones sit in their own strip. */
export function AgencyListings({ listings, featuredId }: { listings: PropertyCardData[]; featuredId: string | null }) {
  const live = listings.filter((p: any) => p.status === 'available' || p.status === 'under_offer');
  const done = listings.filter((p: any) => p.status === 'sold' || p.status === 'let');
  const nSale = live.filter((p: any) => p.listing_type === 'sale').length;
  const nRent = live.filter((p: any) => p.listing_type === 'rent').length;
  const [tab, setTab] = useState<Tab>(nSale >= nRent ? 'sale' : 'rent');
  const [q, setQ] = useState('');
  const [beds, setBeds] = useState(0);
  const [sort, setSort] = useState<'new' | 'low' | 'high'>('new');
  const [showDone, setShowDone] = useState(false);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    let l = live.filter((p: any) => p.listing_type === tab);
    if (term) l = l.filter((p: any) => [p.address_line_1, p.town, p.postcode, p.title].filter(Boolean).join(' ').toLowerCase().includes(term));
    if (beds) l = l.filter((p: any) => Number(p.bedrooms || 0) >= beds);
    l = [...l].sort((a: any, b: any) => sort === 'low' ? Number(a.price) - Number(b.price) : sort === 'high' ? Number(b.price) - Number(a.price) : +new Date(b.created_at) - +new Date(a.created_at));
    const f = l.findIndex((p) => p.id === featuredId);
    if (f > 0) l.unshift(l.splice(f, 1)[0]);
    return l;
  }, [live, tab, q, beds, sort, featuredId]);

  const tabBtn = (t: Tab, label: string, n: number) => (
    <button type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className={`border-b-2 pb-2 text-base font-semibold ${tab === t ? 'border-[#124E50] text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-900'}`}>{label} <span className="font-normal text-slate-500">({n})</span></button>
  );
  const ctl = 'border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';

  return (
    <div>
      <div className="flex gap-6 border-b border-slate-200">{tabBtn('sale', 'For sale', nSale)}{tabBtn('rent', 'To rent', nRent)}</div>
      <div className="mt-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search street, town or postcode" aria-label="Search properties" className={`${ctl} min-w-[200px] flex-1`} />
        <select value={beds} onChange={(e) => setBeds(Number(e.target.value))} aria-label="Bedrooms" className={ctl}><option value={0}>Any bedrooms</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+ bedrooms</option>)}</select>
        <select value={sort} onChange={(e) => setSort(e.target.value as any)} aria-label="Sort" className={ctl}><option value="new">Newest first</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select>
      </div>
      {shown.length === 0 ? (
        <p className="mt-4 border-t border-slate-200 pt-4 text-sm text-slate-500">{live.filter((p: any) => p.listing_type === tab).length === 0 ? `No properties ${tab === 'sale' ? 'for sale' : 'to rent'} right now.` : 'Nothing matches those filters.'}</p>
      ) : (
        <div className="mt-4 grid gap-4 2xl:grid-cols-2">
          {shown.map((p) => (
            <div key={p.id}>
              {p.id === featuredId && <p className="mb-1 text-sm font-semibold text-[#124E50]">Featured by the agency</p>}
              <PropertyCard property={p} />
            </div>
          ))}
        </div>
      )}
      {done.length > 0 && (
        <div className="mt-10 border-t border-slate-200 pt-4">
          <button type="button" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone} className="text-lg font-semibold text-slate-900">Recently sold and let ({done.length}) <span className="text-sm font-normal text-slate-500">{showDone ? 'Hide' : 'Show'}</span></button>
          {showDone && <div className="mt-4 flex flex-col gap-4">{done.map((p) => <PropertyCard key={p.id} property={p} />)}</div>}
        </div>
      )}
    </div>
  );
}
