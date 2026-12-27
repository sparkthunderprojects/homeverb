'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { MODES, RouteSheet, fmtDist, fmtTime, routeMessage, type Mode } from '@/components/property/route-sheet';

type T = Partial<Record<Mode, { s: number; m: number } | 'x'>>;

/** "How long to get to work, school or a station?" Shown on a listing. Journey times come from our own routing, not an outside map. */
export function TravelTimes({ lat, lng, name }: { lat: number | null; lng: number | null; name: string }) {
  const [from, setFrom] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [t, setT] = useState<T | null>(null);
  const [asked, setAsked] = useState('');
  const [sheet, setSheet] = useState<Mode | null>(null);
  if (lat == null || lng == null) return null;

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    const f = from.trim();
    if (f.length < 2) return;
    setBusy(true); setErr(''); setT(null);
    try {
      const out: T = {};
      let off = false, bad = '';
      await Promise.all(MODES.map(async ({ id }) => {
        const r = await fetch(`/api/route-times?from=${encodeURIComponent(f)}&to=${lat},${lng}&mode=${id}`);
        const j: any = await r.json();
        if (j.off) off = true;
        else if (j.error === 'place') bad = 'place';
        else if (j.error) out[id] = 'x';
        else out[id] = { s: j.duration_s, m: j.distance_m };
      }));
      if (off) setErr('Journey times are not switched on yet.');
      else if (bad) setErr(routeMessage('place'));
      else { setT(out); setAsked(f); }
    } catch { setErr(routeMessage('busy')); }
    setBusy(false);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-base font-bold text-slate-900">Journey times</h3>
      <p className="mt-1 text-sm text-slate-500">How long to get from here to work, school or a station.</p>
      <form onSubmit={run} className="mt-3 flex gap-2">
        <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Enter a postcode" aria-label="Place to travel to" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600" />
        <button disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-70">{busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Show times</button>
      </form>
      {err && <p className="mt-3 text-sm text-amber-800">{err}</p>}
      {t && (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {MODES.map(({ id, label, Icon }) => {
              const v = t[id];
              return (
                <button key={id} type="button" disabled={!v || v === 'x'} onClick={() => setSheet(id)} className="rounded-lg bg-slate-50 px-3 py-3 text-left transition hover:bg-teal-50 disabled:opacity-60">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500"><Icon className="h-3.5 w-3.5" />{label}</span>
                  <span className="mt-1 block text-lg font-extrabold text-slate-900">{v && v !== 'x' ? fmtTime(v.s) : 'No route'}</span>
                  {v && v !== 'x' && <span className="text-xs text-slate-500">{fmtDist(v.m)}</span>}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-slate-500">Typical journey, not live. Select a time to see the route and directions.</p>
        </>
      )}
      <RouteSheet open={sheet !== null} onClose={() => setSheet(null)} to={[lat, lng]} name={name} initialFrom={asked} initialMode={sheet || 'drive'} />
    </section>
  );
}
