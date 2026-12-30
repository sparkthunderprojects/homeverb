'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { sendVisitorText } from '@/lib/sms-client';

const DayMap = dynamic(() => import('@/components/tools/viewing-day-map'), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-slate-200" /> });

export type DayStopIn = { id: string; time: string; startMs: number; visitor: string; label: string; lat: number | null; lng: number | null };
type Leg = { min: number; mi: number; coords: [number, number][] } | 'none' | 'off';

export function SmartDay({ stops, slotMinutes }: { stops: DayStopIn[]; slotMinutes: number }) {
  const [legs, setLegs] = useState<Record<string, Leg>>({});
  const [msg, setMsg] = useState('');
  const [late, setLate] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1], b = stops[i];
        if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) { setLegs((l) => ({ ...l, [b.id]: 'none' })); continue; }
        try {
          const j = await (await fetch(`/api/route-times?from=${a.lat},${a.lng}&to=${b.lat},${b.lng}&mode=drive&geometry=1`)).json();
          if (!live) return;
          if (j.off) { setLegs((l) => ({ ...l, [b.id]: 'off' })); continue; }
          setLegs((l) => ({ ...l, [b.id]: j.duration_s ? { min: Math.max(1, Math.round(j.duration_s / 60)), mi: j.distance_m / 1609.34, coords: j.coords || [] } : 'none' }));
        } catch { if (live) setLegs((l) => ({ ...l, [b.id]: 'none' })); }
      }
    })();
    return () => { live = false; };
  }, [stops]);

  const rows = useMemo(() => stops.map((s, i) => {
    const leg = i > 0 ? legs[s.id] : undefined;
    const known = leg && typeof leg === 'object' ? leg : null;
    let spare: number | null = null;
    if (i > 0 && known) { const prev = stops[i - 1]; spare = Math.round((s.startMs - (prev.startMs + slotMinutes * 60000)) / 60000 - known.min); }
    return { s, i, leg, known, spare };
  }), [stops, legs, slotMinutes]);

  const done = rows.filter((r) => r.i > 0).every((r) => r.leg !== undefined);
  const known = rows.filter((r) => r.known);
  const totalMin = known.reduce((a, r) => a + r.known!.min, 0);
  const totalMi = known.reduce((a, r) => a + r.known!.mi, 0);
  const last = stops[stops.length - 1];
  const finish = new Date(last.startMs + slotMinutes * 60000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
  const clashes = rows.filter((r) => r.spare != null && r.spare < 0).length;
  const tight = rows.filter((r) => r.spare != null && r.spare >= 0 && r.spare < 10).length;
  const off = Object.values(legs).includes('off');

  const mapStops = stops.map((s, i) => ({ s, n: i + 1 })).filter((x) => x.s.lat != null && x.s.lng != null).map((x) => ({ n: x.n, lat: x.s.lat as number, lng: x.s.lng as number, label: x.s.label }));
  const lines: [number, number][][] = known.map((r) => r.known!.coords as [number, number][]).filter((c) => c.length > 1);
  const estimated = lines.length === 0;
  const straight: [number, number][][] = estimated && mapStops.length > 1 ? [mapStops.map((m) => [m.lat, m.lng] as [number, number])] : [];

  const withPos = stops.filter((s) => s.lat != null && s.lng != null);
  const gmaps = withPos.length >= 2 ? `https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${withPos[0].lat},${withPos[0].lng}&destination=${withPos[withPos.length - 1].lat},${withPos[withPos.length - 1].lng}${withPos.length > 2 ? `&waypoints=${withPos.slice(1, -1).map((s) => `${s.lat},${s.lng}`).join('%7C')}` : ''}` : null;
  const copy = async () => {
    const t = stops.map((s, i) => `${i + 1}. ${s.time} ${s.label} (${s.visitor})`).join('\n');
    try { await navigator.clipboard.writeText(t); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setMsg('Could not copy. Use Print instead.'); }
  };
  const sendLate = async (s: DayStopIn) => {
    const mins = Number(late[s.id] || 15);
    if (!window.confirm(`Text ${s.visitor} to say you are about ${mins} minutes late for the ${s.time} viewing? This uses 1 SMS credit.`)) return;
    setMsg('Sending...');
    const r = await sendVisitorText(createSupabaseBrowserClient(), s.id, 'late', mins);
    setMsg(r.message);
  };

  return (
    <div className="hv-day">
      <div className="hv-day-stats">
        <div className="hv-widget"><div className="hv-eyebrow">Viewings</div><div className="hv-big-text">{stops.length}</div><div className="hv-muted">first at <b>{stops[0].time}</b></div></div>
        <div className="hv-widget"><div className="hv-eyebrow">Driving</div><div className="hv-big-text">{done && known.length ? `${totalMin} min` : '...'}</div><div className="hv-muted">{done && known.length ? <><b>{totalMi.toFixed(1)} mi</b> in total</> : off ? 'Drive times are not switched on' : 'Working it out'}</div></div>
        <div className="hv-widget"><div className="hv-eyebrow">Finish about</div><div className="hv-big-text">{finish}</div><div className="hv-muted">{slotMinutes} min per viewing</div></div>
        <div className="hv-widget"><div className="hv-eyebrow">Timing</div><div className="hv-big-text" style={{ color: clashes ? '#FF3B30' : tight ? '#FF9500' : '#34C759' }}>{clashes ? `${clashes} clash${clashes > 1 ? 'es' : ''}` : tight ? `${tight} tight` : done ? 'All fine' : '...'}</div><div className="hv-muted">{clashes ? 'You cannot get there in time' : tight ? 'Under 10 minutes spare' : 'Spare time between viewings'}</div></div>
      </div>
      <div className="hv-day-body">
        <div className="hv-day-map">{mapStops.length ? <DayMap stops={mapStops} start={null} startLabel="" lines={lines.length ? lines : straight} estimated={estimated} /> : <p className="hv-muted" style={{ padding: 20 }}>None of today&apos;s homes have a map position yet.</p>}</div>
        <div className="hv-day-list">
          <div className="hv-day-actions print:hidden">
            {gmaps && <a className="hv-btn-blue" href={gmaps} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>}
            <button type="button" className="hv-btn-soft" onClick={copy}>{copied ? 'Copied' : 'Copy route'}</button>
          </div>
          {msg && <p className="hv-muted" role="status" style={{ margin: '0 0 8px' }}>{msg}</p>}
          {rows.map(({ s, i, leg, known: k, spare }) => (
            <div key={s.id}>
              {i > 0 && (
                <div className="hv-day-leg">
                  {k ? <span>{k.min} min drive · {k.mi.toFixed(1)} mi</span> : leg === 'off' ? <span>Drive times are not switched on</span> : leg === 'none' ? <span>No drive time (missing map position)</span> : <span>Working out...</span>}
                  {spare != null && <em className={spare < 0 ? 'bad' : spare < 10 ? 'warn' : 'ok'}>{spare < 0 ? `Clash: ${-spare} min short` : spare < 10 ? `Tight: ${spare} min spare` : `${spare} min spare`}</em>}
                </div>
              )}
              <div className="hv-day-stop">
                <b className="hv-day-n">{i + 1}</b>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{s.time}</b><span className="hv-muted" style={{ marginTop: 0 }}>{s.visitor}</span></div>
                  <div style={{ fontSize: 13 }}>{s.label}</div>
                  {s.lat != null && s.lng != null && <a className="hv-link print:hidden" style={{ fontSize: 12 }} target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${i > 0 && stops[i - 1].lat != null ? `${stops[i - 1].lat},${stops[i - 1].lng}` : ''};${s.lat},${s.lng}`}>Directions</a>}
                  <div className="hv-day-late print:hidden">
                    <select value={late[s.id] || '15'} onChange={(e) => setLate((l) => ({ ...l, [s.id]: e.target.value }))} aria-label="Minutes late">{[10, 15, 20, 30, 45].map((m) => <option key={m} value={m}>{m} min</option>)}</select>
                    <button type="button" onClick={() => sendLate(s)}>Running late? Text them</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          <p className="hv-muted" style={{ fontSize: 12, marginTop: 10 }}>Drive times are typical, not live traffic. Spare time = gap to the next viewing minus the drive, after a {slotMinutes} minute viewing.</p>
        </div>
      </div>
    </div>
  );
}
