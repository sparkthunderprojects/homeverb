'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, Clock } from 'lucide-react';

const MODES = [
  { value: 'drive', label: 'Drive', by: 'by car' },
  { value: 'cycle', label: 'Cycle', by: 'by bike' },
  { value: 'walk', label: 'Walk', by: 'on foot' },
] as const;
const TICKS = [10, 20, 30, 40, 50, 60];

/** "Journey time" in the search bar: homes within N minutes of a place you go to often (work, school, a station). */
export function JourneyTime() {
  const router = useRouter();
  const sp = useSearchParams();
  const urlPlace = sp.get('jt') || '';
  const urlMode = (sp.get('jtm') as 'drive' | 'cycle' | 'walk') || 'drive';
  const urlMins = Math.min(60, Math.max(10, Number(sp.get('jtt')) || 30));
  const active = Boolean(urlPlace);

  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState(urlPlace);
  const [mode, setMode] = useState<'drive' | 'cycle' | 'walk'>(urlMode);
  const [mins, setMins] = useState(urlMins);
  const [area, setArea] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setPlace(urlPlace); setMode(urlMode); setMins(urlMins); }, [urlPlace, urlMode, urlMins]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  // Show the town for a full postcode so people can see they typed the right place (postcodes.io, from the browser)
  useEffect(() => {
    const q = place.trim().replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(q)) { setArea(''); return; }
    const ctl = new AbortController();
    fetch(`https://api.postcodes.io/postcodes/${q}`, { signal: ctl.signal })
      .then((r) => r.json())
      .then((j: any) => setArea(j?.result ? [j.result.admin_ward, j.result.admin_district].filter(Boolean).join(', ') : ''))
      .catch(() => setArea(''));
    return () => ctl.abort();
  }, [place]);

  const push = (changes: Record<string, string>) => {
    const p = new URLSearchParams(sp.toString());
    p.delete('nl'); p.delete('nln');
    for (const [k, v] of Object.entries(changes)) { if (v) p.set(k, v); else p.delete(k); }
    const qs = p.toString();
    router.push(`/properties${qs ? `?${qs}` : ''}`);
  };
  const apply = (e?: React.FormEvent) => {
    e?.preventDefault();
    const t = place.trim();
    if (t.length < 2) return;
    setOpen(false);
    // the travel-time area replaces a drawn area or radius; the place typed in the search box is kept
    push({ jt: t, jtm: mode, jtt: String(mins), poly: '', radius: '' });
  };
  const clear = () => { setOpen(false); setPlace(''); push({ jt: '', jtm: '', jtt: '' }); };

  const byWord = MODES.find((m) => m.value === urlMode)?.by || 'by car';
  const pct = ((mins - 10) / 50) * 100;

  return (
    <div ref={ref} className="relative hidden md:block">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-2 rounded-md bg-white px-3 text-sm font-semibold text-[#0d3a3c] hover:bg-teal-50 focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <Clock className="h-4 w-4 text-[#124E50]" />
        {active ? `${urlMins} min ${byWord} · ${urlPlace.length > 10 ? `${urlPlace.slice(0, 10)}…` : urlPlace.toUpperCase()}` : 'Journey time'}
        <ChevronDown className="h-4 w-4 text-[#0d3a3c]" />
      </button>
      {open && (
        <form onSubmit={apply} className="absolute left-0 top-12 z-50 w-[min(600px,92vw)] rounded-xl bg-white p-6 text-slate-900 shadow-2xl ring-1 ring-black/5">
          <h3 className="text-lg font-bold">Search by journey time</h3>
          <p className="mb-4 mt-1 text-sm text-slate-500">Show only homes within a set travel time of a place you go to often.</p>
          <label className="block">
            <span className="sr-only">Postcode or place</span>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-300 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-teal-500">
              <input
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                maxLength={60}
                autoFocus
                placeholder="Postcode or place, such as MK9 3EQ"
                className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
              />
              {area && <span className="truncate text-xs text-slate-500">{area}</span>}
            </div>
          </label>
          <div className="mt-3.5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="How you travel">
            {MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={mode === m.value}
                onClick={() => setMode(m.value)}
                className={`rounded-lg border px-3 py-2.5 text-sm font-semibold ${mode === m.value ? 'border-[#124E50] bg-[#124E50] text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-baseline justify-between text-sm font-semibold"><span>Up to</span><span>{mins} minutes</span></div>
          <input
            type="range"
            min={10}
            max={60}
            step={5}
            value={mins}
            onChange={(e) => setMins(Number(e.target.value))}
            aria-label="Minutes"
            className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full accent-[#124E50]"
            style={{ background: `linear-gradient(to right,#124E50 ${pct}%,#e2e8f0 ${pct}%)` }}
          />
          <div className="mt-2 flex justify-between px-0.5 text-xs text-slate-500">{TICKS.map((t) => <span key={t}>{t}</span>)}</div>
          <div className="mt-4 flex items-center justify-between">
            <button type="button" onClick={clear} className="text-sm font-semibold text-[#124E50] hover:underline">Clear</button>
            <button type="submit" disabled={place.trim().length < 2} className="rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">Show homes</button>
          </div>
          <p className="mt-3 text-xs text-slate-500">Typical journey times, not live traffic. Based on a normal weekday.</p>
        </form>
      )}
    </div>
  );
}
