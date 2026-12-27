'use client';

import { useEffect, useRef, useState } from 'react';
import { countySuggestions } from '@/lib/places-index';
import { useRouter } from 'next/navigation';
import { Search, Loader2, Sparkles } from 'lucide-react';
import { NL_KEYS, smartParams, type NLParams } from '@/lib/nl-search';

export function HeroSearch() {
  const router = useRouter();
  const [mode, setMode] = useState<'sale' | 'rent' | 'sold' | 'ai'>('sale');
  const [location, setLocation] = useState('');
  const [beds, setBeds] = useState('');
  const [max, setMax] = useState('');

  // ---- location suggestions (postcodes.io, called from the browser, no database calls) ----
  type Suggestion = { label: string; sub: string; value: string; lat?: number; lng?: number };
  const [sugs, setSugs] = useState<Suggestion[]>([]);
  const [sugOpen, setSugOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [picked, setPicked] = useState<Suggestion | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = location.trim();
    if (mode === 'ai' || !sugOpen || q.length < 2 || (picked && picked.value === q)) {
      setSugs([]);
      return;
    }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        if (/^[A-Za-z]{1,2}\d/.test(q)) {
          const compact = q.replace(/\s+/g, '').toUpperCase();
          const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(compact)}/autocomplete?limit=6`, { signal: ctl.signal });
          const j: any = await r.json();
          setSugs(((j.result || []) as string[]).map((pc) => ({ label: pc, sub: 'Postcode', value: pc })));
        } else {
          const r = await fetch(`https://api.postcodes.io/places?q=${encodeURIComponent(q)}&limit=12`, { signal: ctl.signal });
          const j: any = await r.json();
          const rank: Record<string, number> = { City: 0, Town: 1, 'Suburban Area': 2, Village: 3 };
          const seen = new Set<string>();
          const out: Suggestion[] = [];
          for (const x of (j.result || []).filter((x: any) => x.local_type in rank).sort((a: any, b: any) => rank[a.local_type] - rank[b.local_type])) {
            const key = `${x.name_1}|${x.county_unitary || x.region}`.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            const place = String(x.county_unitary || x.region || '').split(' - ')[0].replace(/^None$/, '') || x.region || '';
            out.push({ label: x.name_1, sub: [x.local_type, place].filter(Boolean).join(' · '), value: x.name_1, lat: x.latitude, lng: x.longitude });
            if (out.length >= 6) break;
          }
          const cs = (await countySuggestions(q)).filter((c) => !out.some((o) => o.label.toLowerCase() === c.label.toLowerCase()));
          setSugs([...cs, ...out].slice(0, 7));
        }
        setActive(-1);
      } catch {
        /* aborted or offline */
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [location, sugOpen, picked, mode]);

  useEffect(() => {
    if (!sugOpen) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setSugOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [sugOpen]);

  const search = (loc: string, pick: Suggestion | null) => {
    if (mode === 'sold') {
      const q = loc.trim();
      router.push(q ? `/sold-prices?q=${encodeURIComponent(q)}` : '/sold-prices');
      return;
    }
    const p = new URLSearchParams({ listing_type: mode === 'rent' ? 'rent' : 'sale' });
    if (loc.trim()) p.set('location', loc.trim());
    if (pick?.lat && pick?.lng && pick.value === loc.trim()) {
      p.set('lat', pick.lat.toFixed(4));
      p.set('lng', pick.lng.toFixed(4));
    }
    if (beds) p.set('bedrooms', beds);
    if (max) p.set('max_price', max);
    router.push(`/properties?${p.toString()}`);
  };
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    void run(location);
  };
  const run = async (text: string) => {
    setSugOpen(false);
    if (mode !== 'sold' && (mode === 'ai' || !picked)) {
      setBusy(true);
      const r = await smartParams(text, mode === 'rent' ? 'rent' : 'sale');
      setBusy(false);
      if (r) {
        // a plain-English sentence: what it says wins over the drop-downs
        const np: NLParams = r.params;
        const p = new URLSearchParams({ listing_type: np.listing_type || (mode === 'rent' ? 'rent' : 'sale') });
        for (const k of NL_KEYS) if (k !== 'listing_type' && np[k]) p.set(k, String(np[k]));
        if (!np.bedrooms && beds) p.set('bedrooms', beds);
        if (!np.max_price && max) p.set('max_price', max);
        p.set('nl', text.trim().slice(0, 200));
        if (r.notice) p.set('nln', '1');
        router.push(`/properties?${p.toString()}`);
        return;
      }
    }
    search(text, mode === 'ai' ? null : picked);
  };
  const choose = (x: Suggestion) => {
    setLocation(x.value);
    setPicked(x);
    setSugOpen(false);
    setSugs([]);
    search(x.value, x);
  };
  const prices = mode === 'sale' ? [150000, 250000, 400000, 600000, 1000000] : [750, 1000, 1500, 2000, 3000];
  const tab = (m: 'sale' | 'rent' | 'sold' | 'ai', l: React.ReactNode) => (
    <button type="button" onClick={() => { setMode(m); setMax(''); }} className={`flex-1 rounded-t-xl px-5 py-2.5 text-sm font-semibold transition sm:flex-none ${mode === m ? 'bg-white text-[#124E50]' : 'bg-white/10 text-white hover:bg-white/20'}`}>{l}</button>
  );
  const sel = 'rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-teal-600';
  return (
    <div className="mx-auto mt-8 max-w-3xl text-left">
      <div className="flex gap-1">{tab('sale', 'Buy')}{tab('rent', 'Rent')}{tab('sold', 'Sold prices')}{tab('ai', <span className="inline-flex items-center gap-1.5"><Sparkles className="h-4 w-4" />AI search</span>)}</div>
      <form onSubmit={go} className="flex flex-col gap-3 rounded-b-2xl rounded-tr-2xl bg-white p-3 shadow-xl shadow-slate-900/20 sm:flex-row sm:flex-wrap">
        <div ref={wrapRef} className="relative min-w-[12rem] flex-1">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            value={location}
            onChange={(e) => { setLocation(e.target.value); setPicked(null); setSugOpen(mode !== 'ai'); }}
            onFocus={() => setSugOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' && sugs.length) { e.preventDefault(); setActive((a) => (a + 1) % sugs.length); }
              else if (e.key === 'ArrowUp' && sugs.length) { e.preventDefault(); setActive((a) => (a <= 0 ? sugs.length - 1 : a - 1)); }
              else if (e.key === 'Enter' && sugOpen && active >= 0 && sugs[active]) { e.preventDefault(); choose(sugs[active]); }
              else if (e.key === 'Escape') setSugOpen(false);
            }}
            role="combobox"
            aria-expanded={sugOpen && sugs.length > 0}
            aria-autocomplete="list"
            autoComplete="off"
            placeholder={mode === 'sold' ? 'Postcode, street or town, e.g. BL4 7NS' : mode === 'ai' ? 'Describe your ideal home, e.g. 3 bed house with a garden near Leeds under £350k' : "Town, postcode, or '3 bed house in Leeds under £350k'"}
            aria-label="Location"
            className="w-full rounded-xl border border-slate-200 py-3 pl-12 pr-4 text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
          />
          {sugOpen && sugs.length > 0 && (
            <ul role="listbox" className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              {sugs.map((x, i) => (
                <li key={`${x.label}-${x.sub}`} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(x)}
                    onMouseEnter={() => setActive(i)}
                    className={`flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left text-sm ${i === active ? 'bg-teal-50' : ''}`}
                  >
                    <span className="font-medium text-slate-900">{x.label}</span>
                    <span className="truncate text-xs text-slate-500">{x.sub}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {mode !== 'sold' && mode !== 'ai' && (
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
        <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-8 py-3 font-semibold text-white shadow-md transition hover:bg-teal-700 active:scale-[0.99] disabled:opacity-80">{busy && <Loader2 className="h-4 w-4 animate-spin" />}{mode === 'sold' ? 'Search sold prices' : mode === 'ai' ? 'Search with AI' : 'Search'}</button>
      </form>
      {mode === 'ai' && (
        <div className="mt-3 text-center text-sm text-white">
          <p className="drop-shadow">Describe what you want in your own words. We turn it into filters you can change afterwards.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {['3 bed house with a garden near Leeds under £350k', '2 bed flat to rent in Manchester up to £1,200 pcm', 'chain free bungalow with parking in Cardiff', '4+ bed detached with a garage in Newbury'].map((t) => (
              <button key={t} type="button" onClick={() => { setLocation(t); void run(t); }} className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-white/25">{t}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
