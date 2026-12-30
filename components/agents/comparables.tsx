'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';

export type Comp = { price: number; date: string; type: string; address: string; lat: number; lng: number; miles: number; tenure: string };
const TYPES: Record<string, string> = { D: 'Detached', S: 'Semi-detached', T: 'Terraced', F: 'Flat / maisonette' };
const gbp = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`;
const short = (n: number) => (n >= 1e6 ? `£${(n / 1e6).toFixed(2).replace(/\.?0+$/, '')}m` : `£${Math.round(n / 1000)}k`);
const median = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const nice = (d: string) => { const t = new Date(d); return isNaN(+t) ? d : t.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }); };

function CompMap({ subject, radius, comps }: { subject: { lat: number; lng: number; label: string }; radius: number; comps: Comp[] }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const layer = useRef<any>(null);
  const Lr = useRef<any>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let dead = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (dead || !el.current || mapRef.current) return;
      Lr.current = L;
      const map = L.map(el.current, { center: [subject.lat, subject.lng], zoom: 15 });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { className: 'hv-tiles-soft', maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
      layer.current = L.layerGroup().addTo(map);
      mapRef.current = map; setReady(true);
      setTimeout(() => map.invalidateSize(), 150);
    })();
    return () => { dead = true; if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const L = Lr.current, map = mapRef.current, g = layer.current;
    if (!ready || !L || !map || !g) return;
    g.clearLayers();
    const circle = L.circle([subject.lat, subject.lng], { radius: radius * 1609.34, color: '#007AFF', weight: 1.5, fillColor: '#007AFF', fillOpacity: 0.05, dashArray: '5 6' }).addTo(g);
    for (const c of comps) {
      const icon = L.divIcon({ className: 'hv-pin-wrap', iconSize: [0, 0], html: `<span style="display:block;white-space:nowrap;background:#fff;color:#1d1d1f;font:600 11px Inter,system-ui,sans-serif;padding:3px 8px;border-radius:999px;border:1px solid #c7c7cc;box-shadow:0 1px 4px rgba(0,0,0,.2);transform:translate(-50%,-50%)">${short(c.price)}</span>` });
      L.marker([c.lat, c.lng], { icon, title: `${c.address} · ${gbp(c.price)} · ${nice(c.date)}` }).addTo(g);
    }
    L.marker([subject.lat, subject.lng], { zIndexOffset: 2000, icon: L.divIcon({ className: 'hv-pin-wrap', iconSize: [0, 0], html: `<span style="display:block;white-space:nowrap;background:#007AFF;color:#fff;font:700 12px Inter,system-ui,sans-serif;padding:5px 11px;border-radius:999px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);transform:translate(-50%,-50%)">This home</span>` }) }).addTo(g);
    map.fitBounds(circle.getBounds(), { padding: [20, 20] });
  }, [ready, subject, radius, comps]);
  return <div ref={el} className="h-full w-full" />;
}

export function Comparables({ subject, all, trend, areaName }: { subject: { lat: number; lng: number; label: string; type: string | null }; all: Comp[]; trend: { avg: number | null; change: number | null; month: string | null } | null; areaName: string | null }) {
  const [radius, setRadius] = useState(0.5);
  const [months, setMonths] = useState(24);
  const [type, setType] = useState(subject.type && TYPES[subject.type] ? subject.type : 'all');
  const rows = useMemo(() => {
    const cut = new Date(); cut.setMonth(cut.getMonth() - months);
    const iso = cut.toISOString().slice(0, 10);
    return all.filter((c) => c.miles <= radius && c.date.slice(0, 10) >= iso && (type === 'all' || c.type === type)).sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [all, radius, months, type]);
  const prices = rows.map((r) => r.price);
  const med = median(prices);
  return (
    <div className="hv-comps">
      <div className="hv-patch-bar">
        <div className="hv-tabs">{[0.25, 0.5, 1].map((r) => <button key={r} onClick={() => setRadius(r)} className={radius === r ? 'hv-tab-on' : ''}>{r} mile</button>)}</div>
        <div className="hv-tabs">{[12, 24].map((m) => <button key={m} onClick={() => setMonths(m)} className={months === m ? 'hv-tab-on' : ''}>{m} months</button>)}</div>
        <select value={type} onChange={(e) => setType(e.target.value)} className="hv-patch-in" aria-label="Property type"><option value="all">All types</option>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <div className="hv-patch-body">
        <div className="hv-patch-map hv-comps-map"><CompMap subject={subject} radius={radius} comps={rows} /></div>
        <aside className="hv-patch-list hv-comps-side">
          <div className="hv-widget" style={{ padding: 18 }}>
            <div className="hv-eyebrow">Sold nearby</div>
            {rows.length ? (<>
              <div className="hv-big-text" style={{ fontSize: '2rem' }}>{gbp(med)}</div>
              <div className="hv-muted">Middle sold price of <b>{rows.length}</b> sale{rows.length === 1 ? '' : 's'}</div>
              <div className="hv-muted">Range <b>{gbp(Math.min(...prices))}</b> to <b>{gbp(Math.max(...prices))}</b></div>
            </>) : <p className="hv-muted">No sales match these filters. Try a wider radius or longer period.</p>}
            {trend?.change != null && <div className="hv-muted" style={{ marginTop: 10 }}>{areaName || 'Local authority'} average prices {trend.change >= 0 ? 'up' : 'down'} <b>{Math.abs(trend.change).toFixed(1)}%</b> over 12 months{trend.month ? ` (to ${nice(trend.month)})` : ''}.</div>}
          </div>
          <div className="hv-eyebrow" style={{ padding: '14px 4px 8px' }}>Recent sales</div>
          {rows.slice(0, 40).map((r, i) => (
            <div key={i} className="hv-patch-row" style={{ cursor: 'default' }}>
              <span><b>{gbp(r.price)}</b><small>{r.address}</small></span>
              <em>{nice(r.date)} · {r.miles.toFixed(2)} mi</em>
            </div>
          ))}
          <p className="hv-muted" style={{ fontSize: 12, padding: '12px 4px' }}>Sold prices are HM Land Registry records, up to the date the data was last loaded. This is not a valuation. Condition, size and position change the price of a home, so use your own judgement and inspection.</p>
          <div className="hv-comps-actions"><button onClick={() => window.print()} className="hv-btn-blue">Print comparables</button></div>
        </aside>
      </div>
    </div>
  );
}
