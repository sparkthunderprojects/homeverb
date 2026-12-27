'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Bike, Car, Footprints, Loader2, LocateFixed } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';

const RouteMap = dynamic(() => import('@/components/property/route-map'), { ssr: false, loading: () => <div className="h-full w-full bg-slate-100" /> });

export type Mode = 'walk' | 'cycle' | 'drive';
export const MODES: { id: Mode; label: string; Icon: typeof Car }[] = [
  { id: 'walk', label: 'Walk', Icon: Footprints },
  { id: 'cycle', label: 'Cycle', Icon: Bike },
  { id: 'drive', label: 'Drive', Icon: Car },
];
export const fmtTime = (s: number) => {
  const m = Math.max(1, Math.round(s / 60));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr ${m % 60 ? `${m % 60} min` : ''}`.trim();
};
export const fmtDist = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1609.344).toFixed(1)} mi`);
export const routeMessage = (e: string) =>
  e === 'place' ? 'We could not find that place. Try a full postcode.' : e === 'noroute' ? 'We could not find a route between these places for this way of travelling.' : 'Journey times are busy right now. Please try again in a moment.';

type Result = { distance_m: number; duration_s: number; coords: [number, number][]; steps: { t: string; d: number }[]; from: { lat: number; lng: number } };

/** Slide-over with directions drawn on our own map. Times are typical, not live. */
export function RouteSheet({ open, onClose, to, name, initialFrom = '', initialMode = 'drive' }: { open: boolean; onClose: () => void; to: [number, number]; name: string; initialFrom?: string; initialMode?: Mode }) {
  const [from, setFrom] = useState(initialFrom);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState<Result | null>(null);

  const go = async (f: string, m: Mode) => {
    if (f.trim().length < 2) return;
    setBusy(true); setErr('');
    try {
      const r = await fetch(`/api/route-times?from=${encodeURIComponent(f.trim())}&to=${to[0]},${to[1]}&mode=${m}&geometry=1`);
      const j: any = await r.json();
      if (j.off) { setErr('Directions are not switched on yet.'); setRes(null); }
      else if (j.error) { setErr(routeMessage(j.error)); setRes(null); }
      else setRes(j);
    } catch { setErr(routeMessage('busy')); setRes(null); }
    setBusy(false);
  };

  useEffect(() => {
    if (open) { setFrom(initialFrom); setMode(initialMode); setRes(null); setErr(''); if (initialFrom) void go(initialFrom, initialMode); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const useMine = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => { const v = `${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`; setFrom(v); void go(v, mode); },
      () => setErr('We could not get your location. Type a postcode instead.'),
      { timeout: 8000 },
    );
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <div className="border-b border-slate-100 p-5 pr-12">
          <SheetTitle className="text-lg font-extrabold text-slate-900">Directions</SheetTitle>
          <SheetDescription className="mt-0.5 truncate text-sm text-slate-500">To {name}</SheetDescription>
          <form onSubmit={(e) => { e.preventDefault(); void go(from, mode); }} className="mt-3 flex gap-2">
            <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="From a postcode or place" aria-label="Start point" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600" />
            <button type="button" onClick={useMine} aria-label="Use my location" title="Use my location" className="rounded-lg border border-slate-300 px-2.5 text-slate-600 hover:bg-slate-50"><LocateFixed className="h-4 w-4" /></button>
            <button disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-70">{busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Go</button>
          </form>
          <div className="mt-3 flex gap-2">
            {MODES.map(({ id, label, Icon }) => (
              <button key={id} type="button" onClick={() => { setMode(id); void go(from, id); }} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${mode === id ? 'bg-[#124E50] text-white' : 'border border-slate-300 text-slate-700 hover:bg-slate-50'}`}><Icon className="h-3.5 w-3.5" />{label}</button>
            ))}
          </div>
        </div>
        <div className="h-64 shrink-0 border-b border-slate-100">
          {open && <RouteMap coords={res?.coords || []} from={res ? [res.from.lat, res.from.lng] : null} to={to} />}
        </div>
        <div className="flex-1 overflow-y-auto p-5 text-sm">
          {err && <p className="text-amber-800">{err}</p>}
          {res && (
            <>
              <p className="text-2xl font-extrabold text-slate-900">{fmtTime(res.duration_s)} <span className="text-sm font-medium text-slate-500">· {fmtDist(res.distance_m)}</span></p>
              <ol className="mt-4 space-y-2">
                {res.steps.map((s, i) => (
                  <li key={i} className="flex justify-between gap-3 border-b border-slate-100 pb-2 text-slate-700"><span>{s.t}</span>{s.d > 0 && <span className="shrink-0 text-slate-400">{fmtDist(s.d)}</span>}</li>
                ))}
              </ol>
              <p className="mt-4 text-xs text-slate-500">Typical journey, not live. Traffic, roadworks and the weather can change it. Check before you travel.</p>
            </>
          )}
          {!res && !err && !busy && <p className="text-slate-500">Enter where you are starting from to see the route and how long it takes.</p>}
        </div>
      </SheetContent>
    </Sheet>
  );
}
