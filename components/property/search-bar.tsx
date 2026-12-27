'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { countySuggestions } from '@/lib/places-index';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, Search, X } from 'lucide-react';
import { FilterPanel } from '@/components/property/filter-panel';
import { JourneyTime } from '@/components/property/journey-time';
import { NL_KEYS, smartParams } from '@/lib/nl-search';

export type Facets = { rows: [number, number, string][]; truncated: boolean };

const TYPES = [
  { value: 'detached', label: 'Detached' },
  { value: 'semi-detached', label: 'Semi-detached' },
  { value: 'terraced', label: 'Terraced' },
  { value: 'flat', label: 'Flats' },
  { value: 'bungalow', label: 'Bungalows' },
  { value: 'maisonette', label: 'Maisonettes' },
  { value: 'land', label: 'Land' },
  { value: 'commercial', label: 'Other' },
];
const RADIUS = ['0.25', '0.5', '1', '3', '5', '10', '15', '20', '30', '40'];
const SALE_PRICES = [50000, 100000, 150000, 200000, 250000, 300000, 350000, 400000, 500000, 600000, 750000, 1000000, 1500000, 2000000];
const RENT_PRICES = [300, 500, 750, 1000, 1250, 1500, 2000, 2500, 3000, 4000, 5000];
const BEDS = [1, 2, 3, 4, 5];

const money = (n: number) => (n >= 1000000 ? `£${n / 1000000}m` : n >= 10000 ? `£${n / 1000}k` : `£${n.toLocaleString()}`);

const selectCls =
  'h-10 cursor-pointer appearance-none rounded-md bg-transparent pl-3 pr-7 text-sm font-semibold text-white outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/60 [&>option]:text-slate-900';

function Sel({ label, value, onChange, children, className = '' }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={selectCls}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300" />
    </div>
  );
}

/** Rightmove-style search bar that stays pinned under the site header while the results scroll. */
export function SearchBar({ resultCount, facets, pinned = true }: { resultCount: number; facets?: Facets; pinned?: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();

  const go = (changes: Record<string, string>) => {
    const p = new URLSearchParams(sp.toString());
    // the "we understood" line only belongs to the sentence it came from
    if (!('nl' in changes)) { p.delete('nl'); p.delete('nln'); }
    for (const [k, v] of Object.entries(changes)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    const qs = p.toString();
    router.push(`/properties${qs ? `?${qs}` : ''}`);
  };

  const isRent = sp.get('listing_type') === 'rent';
  const prices = isRent ? RENT_PRICES : SALE_PRICES;
  const minPrice = sp.get('min_price') || '';
  const maxPrice = sp.get('max_price') || '';
  const minBeds = sp.get('bedrooms') || '';
  const maxBeds = sp.get('max_bedrooms') || '';
  const radius = sp.get('radius') || '';
  const urlLocation = sp.get('location') || '';
  const types = useMemo(() => (sp.get('property_type') || '').split(',').filter(Boolean), [sp]);

  // Counts shown next to each option: how many homes you'd get, keeping every OTHER filter as it is now.
  // Hidden when the search matched more listings than we counted (then the numbers wouldn't be exact).
  const counts = useMemo(() => {
    if (!facets || facets.truncated) return null;
    const mn = Number(minPrice) || 0;
    const mx = Number(maxPrice) || Infinity;
    const bLo = Number(minBeds) || 0;
    const bHi = Number(maxBeds) || Infinity;
    const rows = facets.rows;
    const okType = (t: string) => types.length === 0 || types.includes(t);
    const okPrice = (p: number, lo = mn, hi = mx) => (p === 0 && (lo > 0 || hi < Infinity) ? false : p >= lo && p <= hi);
    const okBeds = (b: number, lo = bLo, hi = bHi) => (b < 0 && (lo > 0 || hi < Infinity) ? false : b >= lo && b <= hi);
    const n = (f: (r: [number, number, string]) => boolean) => rows.reduce((a, r) => a + (f(r) ? 1 : 0), 0);
    return {
      minPrice: (v: number) => n((r) => okType(r[2]) && okBeds(r[1]) && okPrice(r[0], v, mx)),
      maxPrice: (v: number) => n((r) => okType(r[2]) && okBeds(r[1]) && okPrice(r[0], mn, v)),
      minBeds: (v: number) => n((r) => okType(r[2]) && okPrice(r[0]) && okBeds(r[1], v, bHi)),
      maxBeds: (v: number) => n((r) => okType(r[2]) && okPrice(r[0]) && okBeds(r[1], bLo, v)),
      type: (v: string) => n((r) => r[2] === v && okPrice(r[0]) && okBeds(r[1])),
    };
  }, [facets, minPrice, maxPrice, minBeds, maxBeds, types]);
  const cnt = (v: number | undefined) => (v === undefined ? '' : ` (${v.toLocaleString()})`);

  const [loc, setLoc] = useState(urlLocation);
  useEffect(() => setLoc(urlLocation), [urlLocation]);

  // ---- location suggestions (postcodes.io, called from the browser, no database calls) ----
  type Suggestion = { label: string; sub: string; value: string; lat?: number; lng?: number };
  const [sugs, setSugs] = useState<Suggestion[]>([]);
  const [sugOpen, setSugOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const locRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const q = loc.trim();
    if (!sugOpen || q.length < 2 || q === urlLocation) {
      setSugs([]);
      return;
    }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const looksPostcode = /^[A-Za-z]{1,2}\d/.test(q);
        if (looksPostcode) {
          const compact = q.replace(/\s+/g, '').toUpperCase();
          const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(compact)}/autocomplete?limit=6`, { signal: ctl.signal });
          const j: any = await r.json();
          const list: string[] = j.result || [];
          setSugs(list.map((pc) => ({ label: pc, sub: 'Postcode', value: pc })));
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
        /* ignore: aborted or offline */
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [loc, sugOpen, urlLocation]);

  useEffect(() => {
    if (!sugOpen) return;
    const onDown = (e: MouseEvent) => {
      if (locRef.current && !locRef.current.contains(e.target as Node)) setSugOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [sugOpen]);

  const pick = (x: Suggestion) => {
    setLoc(x.value);
    setSugOpen(false);
    setSugs([]);
    // lat/lng keep "Newport, Shropshire" apart from "Newport, Wales" when searching by radius
    go({ poly: '', location: x.value, lat: x.lat ? x.lat.toFixed(4) : '', lng: x.lng ? x.lng.toFixed(4) : '' });
  };

  const [typeOpen, setTypeOpen] = useState(false);
  const [draftTypes, setDraftTypes] = useState<string[]>(types);
  const typeRef = useRef<HTMLDivElement>(null);
  useEffect(() => setDraftTypes(types), [types]);
  useEffect(() => {
    if (!typeOpen) return;
    const onDown = (e: MouseEvent) => {
      if (typeRef.current && !typeRef.current.contains(e.target as Node)) closeTypes();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeOpen, draftTypes]);

  const closeTypes = () => {
    setTypeOpen(false);
    if (draftTypes.join(',') !== types.join(',')) go({ property_type: draftTypes.join(',') });
  };

  const typeLabel = types.length === 0 ? 'Property type' : types.length === 1 ? TYPES.find((t) => t.value === types[0])?.label || 'Property type' : `${types.length} types`;

  const divider = <span aria-hidden className="mx-1 hidden h-6 w-px bg-white/20 md:block" />;
  const to = <span className="hidden text-sm text-teal-200 md:inline">to</span>;

  return (
    <div className={`${pinned ? 'sticky top-[116px] sm:top-16' : 'relative'} z-30 bg-[#0B2F31] shadow-md`}>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-1 gap-y-1 px-3 py-2 sm:px-6 lg:px-8">
        <form
          ref={locRef}
          className="relative flex min-w-0 flex-1 basis-56 items-center md:max-w-[22rem] md:flex-none"
          onSubmit={(e) => {
            e.preventDefault();
            if (sugOpen && active >= 0 && sugs[active]) return pick(sugs[active]);
            setSugOpen(false);
            void (async () => {
              const r = await smartParams(loc, isRent ? 'rent' : 'sale');
              if (!r) return go({ poly: '', location: loc.trim(), lat: '', lng: '' });
              // a plain-English sentence replaces the current search
              const next: Record<string, string> = { poly: '', lat: '', lng: '' };
              for (const k of NL_KEYS) if (k !== 'listing_type') next[k] = String((r.params as any)[k] || '');
              if (r.params.listing_type) next.listing_type = r.params.listing_type;
              next.nl = loc.trim().slice(0, 200);
              next.nln = r.notice ? '1' : '';
              go(next);
            })();
          }}
        >
          <div className="relative flex h-10 w-full items-center rounded-md bg-white">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={loc}
              onChange={(e) => {
                setLoc(e.target.value);
                setSugOpen(true);
              }}
              onFocus={() => setSugOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' && sugs.length) {
                  e.preventDefault();
                  setActive((a) => (a + 1) % sugs.length);
                } else if (e.key === 'ArrowUp' && sugs.length) {
                  e.preventDefault();
                  setActive((a) => (a <= 0 ? sugs.length - 1 : a - 1));
                } else if (e.key === 'Escape') {
                  setSugOpen(false);
                }
              }}
              role="combobox"
              aria-expanded={sugOpen && sugs.length > 0}
              aria-autocomplete="list"
              autoComplete="off"
              placeholder={sp.get('poly') ? 'Drawn area on map' : 'Town, postcode or area'}
              aria-label="Location"
              className="h-full w-full rounded-md bg-transparent pl-9 pr-8 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            />
            {loc && (
              <button
                type="button"
                aria-label="Clear location"
                onClick={() => {
                  setLoc('');
                  go({ location: '', radius: '', lat: '', lng: '', poly: '' });
                }}
                className="absolute right-2 rounded p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {sugOpen && sugs.length > 0 && (
            <ul role="listbox" className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-xl">
              {sugs.map((x, i) => (
                <li key={`${x.label}-${x.sub}`} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(x)}
                    onMouseEnter={() => setActive(i)}
                    className={`flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left text-sm ${i === active ? 'bg-teal-50' : ''}`}
                  >
                    <span className="font-medium text-slate-900">{x.label}</span>
                    <span className="truncate text-xs text-slate-500">{x.sub}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        <Sel label="Search radius" value={radius} onChange={(v) => go({ radius: v, poly: '' })} className="hidden md:block">
          <option value="">This area only</option>
          {RADIUS.map((r) => (
            <option key={r} value={r}>
              + {r} {r === '1' ? 'mile' : 'miles'}
            </option>
          ))}
        </Sel>

        {divider}
        <div className="hidden items-center md:flex">
          <Sel label="Minimum price" value={minPrice} onChange={(v) => go({ min_price: v })}>
            <option value="">Min price</option>
            {prices.filter((p) => !maxPrice || p < Number(maxPrice)).map((p) => (
              <option key={p} value={p}>{money(p)}{cnt(counts?.minPrice(p))}</option>
            ))}
          </Sel>
          {to}
          <Sel label="Maximum price" value={maxPrice} onChange={(v) => go({ max_price: v })}>
            <option value="">Max price</option>
            {prices.filter((p) => !minPrice || p > Number(minPrice)).map((p) => (
              <option key={p} value={p}>{money(p)}{cnt(counts?.maxPrice(p))}</option>
            ))}
          </Sel>
        </div>

        {divider}
        <div className="hidden items-center md:flex">
          <Sel label="Minimum bedrooms" value={minBeds} onChange={(v) => go({ bedrooms: v })}>
            <option value="">Min beds</option>
            {BEDS.filter((b) => !maxBeds || b <= Number(maxBeds)).map((b) => (
              <option key={b} value={b}>{b === 5 ? '5+' : b}{cnt(counts?.minBeds(b))}</option>
            ))}
          </Sel>
          {to}
          <Sel label="Maximum bedrooms" value={maxBeds} onChange={(v) => go({ max_bedrooms: v })}>
            <option value="">Max beds</option>
            {BEDS.filter((b) => !minBeds || b >= Number(minBeds)).map((b) => (
              <option key={b} value={b}>{b}{cnt(counts?.maxBeds(b))}</option>
            ))}
          </Sel>
        </div>

        {divider}
        <div ref={typeRef} className="relative hidden md:block">
          <button
            type="button"
            aria-expanded={typeOpen}
            onClick={() => (typeOpen ? closeTypes() : setTypeOpen(true))}
            className="flex h-10 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {typeLabel}
            <ChevronDown className="h-4 w-4 text-teal-300" />
          </button>
          {typeOpen && (
            <div className="absolute left-0 top-11 z-50 w-60 rounded-lg border border-slate-200 bg-white p-2 shadow-xl">
              {TYPES.map((t) => (
                <label key={t.value} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-slate-800 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={draftTypes.includes(t.value)}
                    onChange={() => setDraftTypes((d) => (d.includes(t.value) ? d.filter((x) => x !== t.value) : [...d, t.value]))}
                    className="h-4 w-4 accent-teal-700"
                  />
                  <span className="flex-1">{t.label}</span>
                  {counts && <span className="text-xs text-slate-400">{counts.type(t.value).toLocaleString()}</span>}
                </label>
              ))}
              <div className="mt-1 flex items-center justify-between border-t border-slate-100 px-2 pt-2">
                <button type="button" onClick={() => setDraftTypes([])} className="text-xs font-medium text-slate-500 hover:text-slate-900">Clear</button>
                <button type="button" onClick={closeTypes} className="rounded-md bg-[#124E50] px-3 py-1.5 text-xs font-semibold text-white">Show results</button>
              </div>
            </div>
          )}
        </div>

        {divider}
        <JourneyTime />

        {divider}
        <FilterPanel
          resultCount={resultCount}
          triggerClassName="inline-flex h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/60"
        />
      </div>
    </div>
  );
}
