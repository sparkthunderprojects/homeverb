'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Route } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useSaved } from '@/components/property/saved-provider';
import { formatPrice, haversineMiles } from '@/lib/property-utils';

type P = { id: string; address_line_1: string | null; town: string | null; postcode: string | null; latitude: number | null; longitude: number | null; price: number | null; display_price: string | null; listing_type: string };

const label = (p: P) => [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ');
const hhmm = (mins: number) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

/** Rough road time: straight-line miles x 1.35 at about 22 mph, plus 5 minutes to park. */
function driveMins(a: P, b: P) {
  if (a.latitude == null || a.longitude == null || b.latitude == null || b.longitude == null) return 15;
  const mi = haversineMiles(Number(a.latitude), Number(a.longitude), Number(b.latitude), Number(b.longitude)) * 1.35;
  return Math.max(5, Math.round((mi / 22) * 60) + 5);
}

export function ViewingPlanner() {
  const { saved } = useSaved();
  const [props, setProps] = useState<Record<string, P>>({});
  const [order, setOrder] = useState<string[]>([]);
  const [start, setStart] = useState('10:00');
  const [slot, setSlot] = useState(30);

  useEffect(() => {
    if (!saved.length) return;
    createSupabaseBrowserClient().from('properties').select('id,address_line_1,town,postcode,latitude,longitude,price,display_price,listing_type').in('id', saved).then(({ data }) => {
      setProps(Object.fromEntries((data || []).map((p: any) => [p.id, p as P])));
    });
  }, [saved]);

  const chosen = order.filter((id) => props[id]);
  const toggle = (id: string) => setOrder((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const move = (i: number, d: -1 | 1) => setOrder((o) => { const n = o.slice(); const j = i + d; if (j < 0 || j >= n.length) return n; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const optimise = () => {
    if (chosen.length < 3) return;
    const left = chosen.slice(1); const out = [chosen[0]];
    while (left.length) {
      const last = props[out[out.length - 1]];
      left.sort((a, b) => driveMins(last, props[a]) - driveMins(last, props[b]));
      out.push(left.shift()!);
    }
    setOrder(out);
  };

  const schedule = useMemo(() => {
    const [h, m] = start.split(':').map(Number);
    let t = (h || 0) * 60 + (m || 0);
    return chosen.map((id, i) => {
      const drive = i === 0 ? 0 : driveMins(props[chosen[i - 1]], props[id]);
      t += drive;
      const row = { id, arrive: t, drive };
      t += slot;
      return row;
    });
  }, [chosen, props, start, slot]);

  const mapsUrl = useMemo(() => {
    if (chosen.length < 1) return null;
    const pt = (id: string) => encodeURIComponent(label(props[id]));
    const q = new URLSearchParams({ api: '1', travelmode: 'driving' });
    let u = `https://www.google.com/maps/dir/?${q.toString()}&destination=${pt(chosen[chosen.length - 1])}`;
    if (chosen.length > 1) u += `&origin=${pt(chosen[0])}`;
    if (chosen.length > 2) u += `&waypoints=${chosen.slice(1, -1).map(pt).join('%7C')}`;
    return u;
  }, [chosen, props]);

  if (!saved.length) {
    return <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">You haven&apos;t saved any homes yet. Tap the heart on a listing, then come back. <Link href="/properties" className="font-semibold text-teal-700 hover:underline">Start searching</Link></div>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h2 className="mb-2 text-sm font-semibold text-slate-900">1. Choose homes to view</h2>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {saved.map((id) => props[id] && (
            <li key={id}>
              <label className="flex cursor-pointer items-start gap-3 p-3 text-sm hover:bg-slate-50">
                <input type="checkbox" className="mt-1" checked={order.includes(id)} onChange={() => toggle(id)} />
                <span><span className="block font-medium text-slate-900">{label(props[id])}</span><span className="text-slate-500">{formatPrice(props[id])}</span></span>
              </label>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="mb-2 text-sm font-semibold text-slate-900">2. Your day</h2>
        <div className="mb-3 flex flex-wrap items-end gap-3 text-xs font-medium text-slate-600">
          <label>Start<input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="mt-1 block rounded-lg border border-slate-300 px-2 py-1.5 text-sm" /></label>
          <label>Minutes per viewing<input type="number" min={10} max={120} step={5} value={slot} onChange={(e) => setSlot(Number(e.target.value) || 30)} className="mt-1 block w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-sm" /></label>
          <button onClick={optimise} disabled={chosen.length < 3} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"><Route className="h-4 w-4" /> Shortest route</button>
        </div>
        {chosen.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">Choose at least one home on the left.</p> : (
          <ol className="space-y-2">
            {schedule.map((r, i) => (
              <li key={r.id} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm">
                <span className="w-14 shrink-0 font-bold text-slate-900">{hhmm(r.arrive)}</span>
                <span className="min-w-0 flex-1"><span className="block font-medium text-slate-900">{label(props[r.id])}</span><span className="text-xs text-slate-500">{i > 0 ? `About ${r.drive} min drive from the last viewing` : 'First viewing'}</span></span>
                <span className="flex flex-col"><button onClick={() => move(i, -1)} aria-label="Move up" className="text-slate-400 hover:text-slate-900"><ArrowUp className="h-4 w-4" /></button><button onClick={() => move(i, 1)} aria-label="Move down" className="text-slate-400 hover:text-slate-900"><ArrowDown className="h-4 w-4" /></button></span>
              </li>
            ))}
          </ol>
        )}
        {mapsUrl && <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-4 block rounded-lg bg-[#124E50] px-4 py-2.5 text-center text-sm font-semibold text-white hover:opacity-90">Open route in Google Maps</a>}
        <p className="mt-3 text-xs text-slate-500">Drive times are rough estimates from straight-line distance. Check live traffic, and confirm each viewing time with the agent.</p>
      </div>
    </div>
  );
}
