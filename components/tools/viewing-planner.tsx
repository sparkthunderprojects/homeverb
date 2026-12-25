'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Route } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useSaved } from '@/components/property/saved-provider';
import { formatPrice, haversineMiles } from '@/lib/property-utils';
import { readBuyerProfile, saveBuyerProfile } from '@/lib/buyer-profile';

type P = { id: string; address_line_1: string | null; town: string | null; postcode: string | null; latitude: number | null; longitude: number | null; price: number | null; display_price: string | null; listing_type: string; agency_id: string | null; negotiator_id: string | null };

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
  const [day, setDay] = useState('');
  const [who, setWho] = useState({ name: '', email: '', phone: '' });
  const [req, setReq] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  useEffect(() => { const p = readBuyerProfile(); setWho((w) => ({ name: w.name || p.name, email: w.email || p.email, phone: w.phone || p.phone })); }, []);

  useEffect(() => {
    if (!saved.length) return;
    createSupabaseBrowserClient().from('properties').select('id,address_line_1,town,postcode,latitude,longitude,price,display_price,listing_type,agency_id,negotiator_id').in('id', saved).then(({ data }) => {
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

  // One viewing request per home, each to that home's own agent, with the time from this plan. The agent confirms or suggests another time.
  const sendRequests = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (new FormData(e.currentTarget).get('website')) return setReq('done');
    if (!day || !schedule.length) return;
    setReq('sending');
    const dayText = new Date(day + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const sb = createSupabaseBrowserClient();
    const results = await Promise.all(schedule.map((r) => {
      const p = props[r.id];
      return sb.from('enquiries').insert({
        property_id: p.id, agency_id: p.agency_id, profile_id: p.negotiator_id,
        name: who.name.trim(), email: who.email.trim(), phone: who.phone.trim() || null, kind: 'viewing',
        message: `I'd like to view this home on ${dayText} at about ${hhmm(r.arrive)}. I am planning ${schedule.length === 1 ? 'one viewing' : `${schedule.length} viewings`} that day, so a time close to this would help. Please confirm it or suggest another.`,
      });
    }));
    saveBuyerProfile({ ...readBuyerProfile(), name: who.name.trim(), email: who.email.trim(), phone: who.phone.trim() });
    setReq(results.some((x) => x.error) ? 'error' : 'done');
  };
  const today = new Date().toLocaleDateString('en-CA');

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
        {chosen.length > 0 && chosen.length <= 6 && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-slate-900">3. Ask the agents for these times</h2>
            {req === 'done' ? (
              <p className="mt-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Sent. Each agent has your request and will confirm the time or suggest another. Nothing is booked until they reply.</p>
            ) : (
              <form onSubmit={sendRequests} className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="text-xs font-medium text-slate-600 sm:col-span-2">Day<input type="date" required min={today} value={day} onChange={(e) => setDay(e.target.value)} className="mt-1 block rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900" /></label>
                <input required minLength={2} maxLength={120} placeholder="Your name" aria-label="Your name" value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                <input required type="email" maxLength={200} placeholder="Email" aria-label="Email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                <input type="tel" maxLength={40} placeholder="Phone (optional)" aria-label="Phone" value={who.phone} onChange={(e) => setWho({ ...who, phone: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 sm:col-span-2" />
                <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
                {req === 'error' && <p className="text-sm text-red-600 sm:col-span-2">Some of those did not send. Please try again, or contact the agents from each listing.</p>}
                <p className="text-[11px] leading-snug text-slate-500 sm:col-span-2">Each agent gets only your details and the time for their own home. These are requests, not bookings. See our <Link href="/privacy" className="font-semibold underline">Privacy policy</Link>.</p>
                <button disabled={req === 'sending'} className="rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2">{req === 'sending' ? 'Sending…' : `Send ${chosen.length} viewing ${chosen.length === 1 ? 'request' : 'requests'}`}</button>
              </form>
            )}
          </div>
        )}
        {chosen.length > 6 && <p className="mt-4 text-xs text-slate-500">To send requests, choose 6 homes or fewer.</p>}
        <p className="mt-3 text-xs text-slate-500">Drive times are rough estimates from straight-line distance. Check live traffic, and confirm each viewing time with the agent.</p>
      </div>
    </div>
  );
}
