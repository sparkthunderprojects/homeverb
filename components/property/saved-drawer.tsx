'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Heart, X } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { formatPrice } from '@/lib/property-utils';
import { SaveButton, useSaved, type DrawerTab } from '@/components/property/saved-provider';

type Row = {
  id: string;
  title: string | null;
  town: string | null;
  postcode: string | null;
  price: number | null;
  display_price: string | null;
  listing_type: string;
  bedrooms: number | null;
  bathrooms: number | null;
  property_type: string | null;
  property_images: { url: string; position: number }[];
};

function useRows(ids: string[], enabled: boolean) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const key = ids.join(',');
  useEffect(() => {
    if (!enabled) return;
    if (!ids.length) {
      setRows([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    createSupabaseBrowserClient()
      .from('properties')
      .select('id,title,town,postcode,price,display_price,listing_type,bedrooms,bathrooms,property_type,property_images(url,position)')
      .in('id', ids.slice(0, 50))
      .then(({ data }) => {
        if (cancelled) return;
        const order = new Map(ids.map((id, i) => [id, i]));
        setRows(((data || []) as unknown as Row[]).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);
  return { rows, loading };
}

export function SavedDrawer() {
  const { drawer, openDrawer, closeDrawer, saved, recent, clearRecent } = useSaved();
  const open = drawer !== null;
  const tab: DrawerTab = drawer ?? 'saved';
  const ids = tab === 'saved' ? saved : recent;
  const { rows, loading } = useRows(ids, open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeDrawer();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, closeDrawer]);

  const tabBtn = (t: DrawerTab, label: string, Icon: typeof Heart, n: number) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === t}
      onClick={() => openDrawer(t)}
      className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-sm font-semibold transition ${tab === t ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
    >
      <Icon className="h-4 w-4" /> {label} <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{n}</span>
    </button>
  );

  return (
    <div className={`fixed inset-0 z-[150] ${open ? 'pointer-events-auto' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div onClick={closeDrawer} className={`absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={tab === 'saved' ? 'Saved homes' : 'Recently viewed homes'}
        className={`absolute inset-y-0 right-0 flex w-full max-w-md transform flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-base font-bold text-slate-900">{tab === 'saved' ? 'Saved homes' : 'Recently viewed'}</h2>
          <button onClick={closeDrawer} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div role="tablist" className="flex border-b border-slate-200">
          {tabBtn('saved', 'Saved', Heart, saved.length)}
          {tabBtn('recent', 'Recently viewed', Clock, recent.length)}
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {ids.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              {tab === 'saved' ? <Heart className="mb-3 h-10 w-10 text-slate-300" /> : <Clock className="mb-3 h-10 w-10 text-slate-300" />}
              <p className="font-medium text-slate-900">{tab === 'saved' ? 'No saved homes yet' : 'Nothing viewed yet'}</p>
              <p className="mt-1 text-sm text-slate-500">{tab === 'saved' ? 'Tap the heart on any home to keep it here. Saved homes stay on this device.' : 'Homes you open will appear here so you can get back to them.'}</p>
              <Link href="/properties" onClick={closeDrawer} className="mt-4 rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white">Start searching</Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {loading && rows.length === 0 && ids.slice(0, 4).map((i) => <li key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}
              {rows.map((r) => {
                const img = r.property_images?.slice().sort((a, b) => a.position - b.position)[0]?.url;
                return (
                  <li key={r.id} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-teal-300">
                    <Link href={`/properties/${r.id}`} onClick={closeDrawer} className="block h-24 w-28 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {img && <img src={img} alt={r.title || 'Property'} loading="lazy" className="h-full w-full object-cover" />}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-1">
                        <p className="font-bold text-slate-900">{formatPrice(r)}</p>
                        <SaveButton id={r.id} className="shrink-0 rounded-full p-1 text-slate-400 hover:text-red-500" />
                      </div>
                      <p className="text-xs text-slate-500">{[r.bedrooms != null ? `${r.bedrooms} bed` : null, r.bathrooms != null ? `${r.bathrooms} bath` : null, r.property_type].filter(Boolean).join(' · ')}</p>
                      <Link href={`/properties/${r.id}`} onClick={closeDrawer} className="mt-auto line-clamp-2 text-sm font-medium text-slate-800 hover:text-teal-700">{r.title}</Link>
                      <p className="line-clamp-1 text-xs text-slate-400">{[r.town, r.postcode].filter(Boolean).join(', ')}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {ids.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm">
            {tab === 'recent' ? (
              <button onClick={clearRecent} className="font-medium text-slate-500 hover:text-slate-800">Clear history</button>
            ) : (
              <span className="text-slate-500">{saved.length} saved</span>
            )}
            <Link href="/compare" onClick={closeDrawer} className="sr-only">Compare</Link>
            <Link href="/properties" onClick={closeDrawer} className="font-semibold text-teal-700 hover:underline">Keep searching</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
