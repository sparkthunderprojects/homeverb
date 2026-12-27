'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Printer, Route, X } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useSaved } from '@/components/property/saved-provider';
import { formatPrice, haversineMiles } from '@/lib/property-utils';
import { readBuyerProfile, saveBuyerProfile } from '@/lib/buyer-profile';
import { AgencyLogo } from '@/components/agents/agency-logo';

const DayMap = dynamic(() => import('@/components/tools/viewing-day-map'), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-slate-200" /> });

type P = {
  id: string; address_line_1: string | null; town: string | null; postcode: string | null; latitude: number | null; longitude: number | null;
  price: number | null; display_price: string | null; listing_type: string; property_type: string | null; bedrooms: number | null;
  agency_id: string | null; negotiator_id: string | null;
  photo: string | null; agency_name: string | null; agency_logo: string | null;
};
type Mode = 'drive' | 'cycle' | 'walk';
type Leg = { mins: number; coords: [number, number][]; est: boolean };

const MODE_WORD: Record<Mode, string> = { drive: 'drive', cycle: 'cycle', walk: 'walk' };
const MODE_URL: Record<Mode, string> = { drive: 'driving', cycle: 'bicycling', walk: 'walking' };
const label = (p: P) => [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ');
const hhmm = (mins: number) => `${String(Math.floor(((mins % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((mins % 60) + 60) % 60).padStart(2, '0')}`;
const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim() : `${m} min`);
const nextSaturday = () => { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return d.toLocaleDateString('en-CA'); };

/** Rough fallback when the routing service is not available: straight-line miles x 1.35 at a typical speed. */
function estimate(a: { lat: number; lng: number } | null, b: { lat: number; lng: number } | null, mode: Mode): Leg {
  if (!a || !b) return { mins: 15, coords: [], est: true };
  const mi = haversineMiles(a.lat, a.lng, b.lat, b.lng) * 1.35;
  const mph = mode === 'drive' ? 22 : mode === 'cycle' ? 10 : 3;
  return { mins: Math.max(mode === 'drive' ? 5 : 2, Math.round((mi / mph) * 60) + (mode === 'drive' ? 5 : 0)), coords: [[a.lat, a.lng], [b.lat, b.lng]], est: true };
}
const posOf = (p?: P) => (p && p.latitude != null && p.longitude != null ? { lat: Number(p.latitude), lng: Number(p.longitude) } : null);

async function fetchLeg(from: string, to: { lat: number; lng: number } | null, mode: Mode): Promise<{ leg: Leg | null; from?: { lat: number; lng: number } }> {
  if (!to) return { leg: null };
  try {
    const r = await fetch(`/api/route-times?from=${encodeURIComponent(from)}&to=${to.lat},${to.lng}&mode=${mode}&geometry=1`);
    const j: any = await r.json();
    if (j && typeof j.duration_s === 'number') return { leg: { mins: Math.max(1, Math.round(j.duration_s / 60)), coords: (j.coords || []) as [number, number][], est: false }, from: j.from };
    return { leg: null, from: j?.from };
  } catch { return { leg: null }; }
}

export function ViewingPlanner() {
  const { saved } = useSaved();
  const [props, setProps] = useState<Record<string, P>>({});
  const [order, setOrder] = useState<string[]>([]);
  const [seeded, setSeeded] = useState(false);
  const [start, setStart] = useState('10:00');
  const [slot, setSlot] = useState(30);
  const [day, setDay] = useState('');
  const [startPlace, setStartPlace] = useState('');
  const [mode, setMode] = useState<Mode>('drive');
  const [who, setWho] = useState({ name: '', email: '', phone: '' });
  const [req, setReq] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [formOpen, setFormOpen] = useState(false);
  const [needDay, setNeedDay] = useState(false);
  const [legs, setLegs] = useState<Leg[]>([]);
  const [startLeg, setStartLeg] = useState<Leg | null>(null);
  const [startPos, setStartPos] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => { const p = readBuyerProfile(); setWho((w) => ({ name: w.name || p.name, email: w.email || p.email, phone: w.phone || p.phone })); setDay(nextSaturday()); }, []);

  useEffect(() => {
    if (!saved.length) return;
    createSupabaseBrowserClient()
      .from('properties')
      .select('id,address_line_1,town,postcode,latitude,longitude,price,display_price,listing_type,property_type,bedrooms,agency_id,negotiator_id,property_images(url,position),agents:agency_id(name,logo_url)')
      .in('id', saved)
      .then(({ data }) => {
        setProps(Object.fromEntries((data || []).map((r: any) => {
          const img = (r.property_images || []).slice().sort((a: any, b: any) => a.position - b.position)[0]?.url ?? null;
          const ag = Array.isArray(r.agents) ? r.agents[0] : r.agents;
          return [r.id, { ...r, photo: img, agency_name: ag?.name ?? null, agency_logo: ag?.logo_url ?? null } as P];
        })));
      });
  }, [saved]);

  // start with the first four saved homes lined up; the buyer can add or remove any
  useEffect(() => {
    if (seeded || !Object.keys(props).length) return;
    setOrder(saved.filter((id) => props[id]).slice(0, 4));
    setSeeded(true);
  }, [props, saved, seeded]);

  const chosen = order.filter((id) => props[id]);
  const chosenKey = chosen.join(',');
  const toggle = (id: string) => setOrder((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const move = (i: number, d: -1 | 1) => setOrder((o) => { const n = o.filter((id) => props[id]); const j = i + d; if (j < 0 || j >= n.length) return o; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const optimise = () => {
    if (chosen.length < 3) return;
    const left = chosen.slice(1); const out = [chosen[0]];
    const d = (a: P, b: P) => { const x = posOf(a), y = posOf(b); return x && y ? haversineMiles(x.lat, x.lng, y.lat, y.lng) : 99; };
    while (left.length) {
      const last = props[out[out.length - 1]];
      left.sort((a, b) => d(last, props[a]) - d(last, props[b]));
      out.push(left.shift()!);
    }
    setOrder(out);
  };

  // Real journey times and the road route for each leg (our server asks the routing service; falls back to estimates)
  useEffect(() => {
    if (!chosen.length) { setLegs([]); setStartLeg(null); setStartPos(null); return; }
    let dead = false;
    const t = setTimeout(async () => {
      const ps = chosen.map((id) => props[id]);
      const legReqs = ps.slice(1).map((p, i) => {
        const a = posOf(ps[i]);
        return a ? fetchLeg(`${a.lat},${a.lng}`, posOf(p), mode) : Promise.resolve({ leg: null });
      });
      const sp = startPlace.trim();
      const startReq = sp.length >= 2 ? fetchLeg(sp, posOf(ps[0]), mode) : Promise.resolve({ leg: null as Leg | null, from: undefined });
      const [rest, st] = await Promise.all([Promise.all(legReqs), startReq]);
      if (dead) return;
      setLegs(rest.map((r, i) => r.leg || estimate(posOf(ps[i]), posOf(ps[i + 1]), mode)));
      if (sp.length >= 2) {
        const sPos = st.from || null;
        setStartPos(sPos);
        setStartLeg(st.leg || (sPos ? estimate(sPos, posOf(ps[0]), mode) : null));
      } else { setStartPos(null); setStartLeg(null); }
    }, 450);
    return () => { dead = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosenKey, startPlace, mode, Object.keys(props).length]);

  const schedule = useMemo(() => {
    const [h, m] = start.split(':').map(Number);
    const leave = (h || 0) * 60 + (m || 0);
    let t = leave + (startLeg ? startLeg.mins : 0);
    const rows = chosen.map((id, i) => {
      const drive = i === 0 ? 0 : (legs[i - 1]?.mins ?? 15);
      t += drive;
      const row = { id, arrive: t, drive };
      t += slot;
      return row;
    });
    const driving = (startLeg?.mins || 0) + rows.reduce((a, r) => a + r.drive, 0);
    return { rows, leave, end: t, driving, total: t - (startLeg ? leave : rows[0]?.arrive ?? leave) };
  }, [chosen, legs, startLeg, start, slot]);
  const anyEstimate = legs.some((l) => l.est) || Boolean(startLeg?.est);

  const lines = useMemo(() => [...(startLeg ? [startLeg.coords] : []), ...legs.map((l) => l.coords)], [legs, startLeg]);
  const stops = useMemo(() => chosen.map((id, i) => { const p = posOf(props[id]); return p ? { n: i + 1, lat: p.lat, lng: p.lng, label: label(props[id]) } : null; }).filter(Boolean) as { n: number; lat: number; lng: number; label: string }[], [chosen, props]);

  const sendRequests = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (new FormData(e.currentTarget).get('website')) return setReq('done');
    if (!day) { setNeedDay(true); return; }
    if (!schedule.rows.length) return;
    setReq('sending');
    const dayText = new Date(day + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const sb = createSupabaseBrowserClient();
    // One viewing request per home, each to that home's own agent, with the time from this plan. The agent confirms or suggests another time.
    const results = await Promise.all(schedule.rows.map((r) => {
      const p = props[r.id];
      return sb.from('enquiries').insert({
        property_id: p.id, agency_id: p.agency_id, profile_id: p.negotiator_id,
        name: who.name.trim(), email: who.email.trim(), phone: who.phone.trim() || null, kind: 'viewing',
        message: `I'd like to view this home on ${dayText} at about ${hhmm(r.arrive)}. I am planning ${schedule.rows.length === 1 ? 'one viewing' : `${schedule.rows.length} viewings`} that day, so a time close to this would help. Please confirm it or suggest another.`,
      });
    }));
    saveBuyerProfile({ ...readBuyerProfile(), name: who.name.trim(), email: who.email.trim(), phone: who.phone.trim() });
    setReq(results.some((x) => x.error) ? 'error' : 'done');
  };
  const today = new Date().toLocaleDateString('en-CA');

  const mapsUrl = useMemo(() => {
    if (chosen.length < 1) return null;
    const pt = (id: string) => encodeURIComponent(label(props[id]));
    const q = new URLSearchParams({ api: '1', travelmode: MODE_URL[mode] });
    let u = `https://www.google.com/maps/dir/?${q.toString()}&destination=${pt(chosen[chosen.length - 1])}`;
    const origin = startPlace.trim() ? encodeURIComponent(startPlace.trim()) : chosen.length > 1 ? pt(chosen[0]) : '';
    if (origin) u += `&origin=${origin}`;
    const way = startPlace.trim() ? chosen.slice(0, -1) : chosen.slice(1, -1);
    if (way.length) u += `&waypoints=${way.map(pt).join('%7C')}`;
    return u;
  }, [chosen, props, mode, startPlace]);

  const box = 'rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,.08),0_4px_10px_-2px_rgba(15,23,42,.12)]';
  const ctl = 'rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-slate-900';
  const ctlIn = 'mt-0.5 block w-full min-w-0 bg-transparent text-sm font-semibold text-slate-900 outline-none';
  const small = 'block text-[11.5px] font-medium text-slate-500';

  const band = (
    <div className="bg-[#16282C] pb-7 pt-6 text-white print:bg-white print:text-slate-900">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[26px]">Plan your viewing day</h1>
        <p className="mt-1 text-sm text-slate-300 print:text-slate-600">Line up your saved homes into one route. Each agent confirms their own time.</p>
        {saved.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-3 print:hidden">
            <label className={`${ctl} min-w-[170px] ${needDay && !day ? 'ring-2 ring-amber-400' : ''}`}><span className={small}>Date</span><input type="date" min={today} value={day} onChange={(e) => { setDay(e.target.value); setNeedDay(false); }} className={ctlIn} /></label>
            <label className={`${ctl} min-w-[170px]`}><span className={small}>Start from</span><input value={startPlace} onChange={(e) => setStartPlace(e.target.value)} maxLength={60} placeholder="Postcode (optional)" className={`${ctlIn} placeholder:font-normal placeholder:text-slate-400`} /></label>
            <label className={`${ctl} min-w-[130px]`}><span className={small}>Start time</span><input type="time" value={start} onChange={(e) => setStart(e.target.value)} className={ctlIn} /></label>
            <label className={`${ctl} min-w-[130px]`}><span className={small}>Travelling by</span><select value={mode} onChange={(e) => setMode(e.target.value as Mode)} className={ctlIn}><option value="drive">Car</option><option value="cycle">Bike</option><option value="walk">Walk</option></select></label>
            <label className={`${ctl} min-w-[170px]`}><span className={small}>Time at each home</span><select value={slot} onChange={(e) => setSlot(Number(e.target.value))} className={ctlIn}>{[15, 20, 30, 40, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></label>
          </div>
        )}
      </div>
    </div>
  );

  if (!saved.length) {
    return (
      <div className="bg-slate-100">
        {band}
        <div className="mx-auto max-w-3xl px-4 py-10"><div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">You haven&apos;t saved any homes yet. Tap the heart on a listing, then come back. <Link href="/properties" className="font-semibold text-teal-700 hover:underline">Start searching</Link></div></div>
      </div>
    );
  }

  const startLabel = startPlace.trim().toUpperCase().slice(0, 14);
  const word = MODE_WORD[mode];
  const rest = saved.filter((id) => props[id] && !order.includes(id));

  return (
    <div className="bg-slate-100">
      <style>{'@media print{header,nav,footer{display:none!important}}'}</style>
      {band}
      <div className="mx-auto grid max-w-[1440px] gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,640px)_1fr] lg:px-8">
        <div>
          {chosen.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">Add at least one saved home below to start your day.</p>
          ) : (
            <ol>
              {startLeg && (
                <li className="flex items-center gap-3 pb-1">
                  <span className="w-[62px] shrink-0 text-right text-[15px] font-bold text-slate-900">{hhmm(schedule.leave)}<span className="block text-[11.5px] font-medium text-slate-500">Leave</span></span>
                  <span className="text-[12.5px] font-semibold text-slate-600">{startPlace.trim().toUpperCase()} · {startLeg.mins} min {word}</span>
                </li>
              )}
              {schedule.rows.map((r, i) => {
                const p = props[r.id];
                return (
                  <li key={r.id}>
                    {i > 0 && (
                      <div className="flex"><span className="w-[62px] shrink-0" /><span className="ml-[28px] border-l-2 border-dashed border-slate-400 py-1.5 pl-3.5 text-[12.5px] font-semibold text-slate-600">{r.drive} min {word}</span></div>
                    )}
                    <div className="flex gap-0">
                      <span className="w-[62px] shrink-0 pr-3.5 pt-3.5 text-right text-[15px] font-bold text-slate-900">{hhmm(r.arrive)}<span className="block text-[11.5px] font-medium text-slate-500">Arrive</span></span>
                      <div className={`${box} flex min-w-0 flex-1 items-center gap-3 p-2.5 pr-3`}>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#124E50] text-[13px] font-bold text-white">{i + 1}</span>
                        <Link href={`/properties/${p.id}`} target="_blank" className="block h-[82px] w-[120px] shrink-0 overflow-hidden rounded-lg bg-slate-200" aria-label={`View ${label(p)}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {p.photo && <img src={p.photo} alt="" loading="lazy" className="h-full w-full object-cover" />}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <b className="text-[17px] text-slate-900">{formatPrice(p)}</b>
                          <div className="truncate text-[12.5px] text-slate-700">{label(p)}</div>
                          <div className="text-xs text-slate-500">{[p.bedrooms != null ? `${p.bedrooms} bed` : '', (p.property_type || '').replace(/-/g, ' ')].filter(Boolean).join(' ')}</div>
                          {p.agency_name && <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#124E50]"><AgencyLogo name={p.agency_name} logo={p.agency_logo} size={26} /><span className="truncate">{p.agency_name}</span></div>}
                        </div>
                        <span className="flex shrink-0 flex-col items-center gap-0.5 print:hidden">
                          <button onClick={() => toggle(r.id)} aria-label="Remove from day" className="rounded p-1 text-slate-400 hover:text-slate-900"><X className="h-4 w-4" /></button>
                          <button onClick={() => move(i, -1)} aria-label="Move up" className="text-slate-400 hover:text-slate-900"><ArrowUp className="h-3.5 w-3.5" /></button>
                          <button onClick={() => move(i, 1)} aria-label="Move down" className="text-slate-400 hover:text-slate-900"><ArrowDown className="h-3.5 w-3.5" /></button>
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {chosen.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 pl-[76px] text-[13px] font-semibold text-[#124E50] print:hidden">
              <button onClick={optimise} disabled={chosen.length < 3} className="inline-flex items-center gap-1.5 hover:underline disabled:opacity-40"><Route className="h-4 w-4" /> Shortest route</button>
              {mapsUrl && <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">Open route in Google Maps</a>}
            </div>
          )}

          {rest.length > 0 && (
            <div className="mt-4 print:hidden">
              <p className="mb-2 pl-[76px] text-[12.5px] font-semibold text-slate-500">Also saved</p>
              <ul className="space-y-2 pl-[76px]">
                {rest.map((id) => (
                  <li key={id} className="flex items-center gap-3 rounded-[10px] border border-dashed border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-700">
                    <b className="text-slate-900">{formatPrice(props[id])}</b>
                    <span className="min-w-0 flex-1 truncate">{label(props[id])}</span>
                    <button onClick={() => toggle(id)} className="shrink-0 font-semibold text-[#124E50] hover:underline">Add to day</button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {chosen.length > 0 && (
            <div className={`${box} mt-4 p-4 print:hidden`}>
              {req === 'done' ? (
                <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Sent. Each agent has your request and will confirm the time or suggest another. Nothing is booked until they reply.</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <b className="text-[15px] text-slate-900">{chosen.length} {chosen.length === 1 ? 'viewing' : 'viewings'}, finishing about {hhmm(schedule.end)}</b>
                      <p className="mt-0.5 max-w-sm text-xs text-slate-500">We send each agent a request for their time. Nothing is booked until the agent confirms.</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Printer className="h-4 w-4" /> Print plan</button>
                      {chosen.length <= 6 && <button onClick={() => { if (!day) setNeedDay(true); setFormOpen(true); }} className="whitespace-nowrap rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90">Request {chosen.length} {chosen.length === 1 ? 'viewing' : 'viewings'}</button>}
                    </div>
                  </div>
                  {chosen.length > 6 && <p className="mt-3 text-xs text-slate-500">To send requests, choose 6 homes or fewer.</p>}
                  {formOpen && chosen.length <= 6 && (
                    <form onSubmit={sendRequests} className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-2">
                      {needDay && !day && <p className="text-sm text-amber-700 sm:col-span-2">Choose a date at the top first.</p>}
                      <input required minLength={2} maxLength={120} placeholder="Your name" aria-label="Your name" value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                      <input required type="email" maxLength={200} placeholder="Email" aria-label="Email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900" />
                      <input type="tel" maxLength={40} placeholder="Phone (optional)" aria-label="Phone" value={who.phone} onChange={(e) => setWho({ ...who, phone: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 sm:col-span-2" />
                      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
                      {req === 'error' && <p className="text-sm text-red-600 sm:col-span-2">Some of those did not send. Please try again, or contact the agents from each listing.</p>}
                      <p className="text-[11px] leading-snug text-slate-500 sm:col-span-2">Each agent gets only your details and the time for their own home. These are requests, not bookings. See our <Link href="/privacy" className="font-semibold underline">Privacy policy</Link>.</p>
                      <button disabled={req === 'sending'} className="rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2">{req === 'sending' ? 'Sending…' : `Send ${chosen.length} viewing ${chosen.length === 1 ? 'request' : 'requests'}`}</button>
                    </form>
                  )}
                </>
              )}
            </div>
          )}
          <p className="mt-3 pl-1 text-xs text-slate-500">{anyEstimate ? 'Journey times are estimates from straight-line distance.' : 'Typical journey times, not live traffic.'} Confirm each viewing time with the agent.</p>
        </div>

        <div className="relative h-[460px] overflow-hidden rounded-xl bg-slate-200 shadow-[0_1px_2px_rgba(15,23,42,.08),0_4px_10px_-2px_rgba(15,23,42,.12)] lg:sticky lg:top-20 lg:h-[calc(100vh-7rem)] lg:min-h-[520px] print:hidden">
          {stops.length > 0 ? (
            <DayMap stops={stops} start={startPos ? [startPos.lat, startPos.lng] : null} startLabel={startLabel} lines={lines} estimated={anyEstimate} />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-500">Your route appears here once you add a home with a map location.</div>
          )}
          {chosen.length > 0 && (
            <div className="absolute right-3 top-3 z-[500] rounded-lg bg-white px-3.5 py-2.5 text-[13px] font-semibold text-slate-900 shadow-md">
              About {dur(schedule.total)} in total
              <span className="mt-0.5 block text-xs font-medium text-slate-500">{schedule.driving} min of {word === 'drive' ? 'driving' : word === 'cycle' ? 'cycling' : 'walking'}, {chosen.length} × {slot} min {chosen.length === 1 ? 'viewing' : 'viewings'}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
