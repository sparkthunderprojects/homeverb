'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import Link from 'next/link';

export type PatchPin = {
  id: string; lat: number; lng: number; status: string; listing: string; price: number | null; priceLabel: string;
  address: string; beds: number | null; branch: string; image: string | null; views: number; saves: number; enquiries: number; approx: boolean;
};

const COLOUR: Record<string, string> = { available: '#34C759', under_offer: '#AF52DE', sstc: '#AF52DE', let_agreed: '#FF9500' };
const colourOf = (s: string) => COLOUR[s] || '#8E8E93';
const labelOf = (s: string) => ({ available: 'Available', under_offer: 'Under offer', sstc: 'Under offer', let_agreed: 'Let agreed', sold: 'Sold', let: 'Let' } as Record<string, string>)[s] || s.replace(/_/g, ' ');

function PatchLeaflet({ pins, picked, onBounds, flyTo, onPick }: { pins: PatchPin[]; picked: string | null; onBounds: (ids: string[]) => void; flyTo: { id: string; n: number } | null; onPick: (id: string | null) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const Lref = useRef<any>(null);
  const layer = useRef<any>(null);
  const markers = useRef<Map<string, any>>(new Map());
  const pinsRef = useRef(pins);
  pinsRef.current = pins;

  useEffect(() => {
    let dead = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (dead || !el.current || mapRef.current) return;
      Lref.current = L;
      const map = L.map(el.current, { zoomControl: false, center: [52.5, -1.5], zoom: 6 });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { className: 'hv-tiles-soft', maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
      L.control.zoom({ position: 'bottomleft' }).addTo(map);
      layer.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      const report = () => {
        const b = map.getBounds();
        onBounds(pinsRef.current.filter((p) => b.contains([p.lat, p.lng])).map((p) => p.id));
      };
      map.on('moveend', report);
      map.on('click', () => onPick(null));
      setTimeout(() => { map.invalidateSize(); }, 150);
      (map as any)._report = report;
      draw();
    })();
    return () => { dead = true; if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = () => {
    const L = Lref.current, map = mapRef.current, g = layer.current;
    if (!L || !map || !g) return;
    g.clearLayers(); markers.current.clear();
    for (const p of pinsRef.current) {
      const c = colourOf(p.status);
      const on = p.id === picked;
      const icon = L.divIcon({ className: 'hv-pin-wrap', iconSize: [0, 0], html: `<span style="display:block;white-space:nowrap;background:${c};color:#fff;font:700 12px Inter,system-ui,sans-serif;padding:5px 10px;border-radius:999px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);transform:translate(-50%,-50%) scale(${on ? 1.18 : 1});${p.approx ? 'opacity:.75;' : ''}">${p.priceLabel}</span>` });
      const m = L.marker([p.lat, p.lng], { icon, zIndexOffset: on ? 1000 : 0 }).addTo(g);
      m.on('click', (e: any) => { L.DomEvent.stopPropagation(e); onPick(p.id); });
      markers.current.set(p.id, m);
    }
  };

  useEffect(() => {
    const map = mapRef.current, L = Lref.current;
    if (!map || !L) return;
    draw();
    if (pins.length && !picked) map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), { padding: [60, 60], maxZoom: 15 });
    else (map as any)._report?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pins]);

  useEffect(() => { draw(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  useEffect(() => {
    if (!flyTo || !mapRef.current) return;
    const p = pinsRef.current.find((x) => x.id === flyTo.id);
    if (p) mapRef.current.flyTo([p.lat, p.lng], Math.max(mapRef.current.getZoom(), 15), { duration: 0.6 });
  }, [flyTo]);

  return <div ref={el} className="h-full w-full" />;
}

export function PatchMap({ pins, branches, missing }: { pins: PatchPin[]; branches: string[]; missing: number }) {
  const [tab, setTab] = useState<'all' | 'sale' | 'let' | 'offer'>('all');
  const [branch, setBranch] = useState('');
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [inView, setInView] = useState<string[] | null>(null);
  const [fly, setFly] = useState<{ id: string; n: number } | null>(null);

  const shown = useMemo(() => pins.filter((p) => {
    if (tab === 'sale' && p.listing !== 'sale') return false;
    if (tab === 'let' && p.listing !== 'rent') return false;
    if (tab === 'offer' && !['under_offer', 'sstc', 'let_agreed'].includes(p.status)) return false;
    if (branch && p.branch !== branch) return false;
    if (q && !`${p.address} ${p.branch}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }), [pins, tab, branch, q]);

  const list = useMemo(() => (inView ? shown.filter((p) => inView.includes(p.id)) : shown), [shown, inView]);
  const sel = picked ? shown.find((p) => p.id === picked) : null;
  const tabs: [typeof tab, string][] = [['all', 'All'], ['sale', 'For sale'], ['let', 'To let'], ['offer', 'Under offer']];

  return (
    <div className="hv-patch">
      <div className="hv-patch-bar">
        <div className="hv-tabs">{tabs.map(([k, l]) => <button key={k} onClick={() => { setTab(k); setPicked(null); }} className={tab === k ? 'hv-tab-on' : ''}>{l}</button>)}</div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search address" className="hv-patch-in" aria-label="Search address" />
        {branches.length > 1 && <select value={branch} onChange={(e) => setBranch(e.target.value)} className="hv-patch-in" aria-label="Branch"><option value="">All branches</option>{branches.map((b) => <option key={b}>{b}</option>)}</select>}
        <span className="hv-muted" style={{ marginTop: 0, marginLeft: 'auto' }}>{shown.length} on the map{missing > 0 ? ` · ${missing} without a position` : ''}</span>
      </div>
      <div className="hv-patch-body">
        <div className="hv-patch-map">
          <PatchLeaflet pins={shown} picked={picked} onBounds={setInView} flyTo={fly} onPick={setPicked} />
          <div className="hv-patch-legend">
            {[['#34C759', 'Available'], ['#AF52DE', 'Under offer'], ['#FF9500', 'Let agreed']].map(([c, l]) => <span key={l}><i style={{ background: c }} />{l}</span>)}
          </div>
          {sel && (
            <div className="hv-patch-card">
              {sel.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={sel.image} alt="" />}
              <div className="hv-patch-card-b">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b style={{ fontSize: 17 }}>{sel.priceLabel}</b><span className="hv-pill" style={{ color: colourOf(sel.status) }}>{labelOf(sel.status)}</span></div>
                <div style={{ fontSize: 13, marginTop: 2 }}>{sel.address}</div>
                <div className="hv-muted" style={{ fontSize: 12 }}>{sel.beds != null ? `${sel.beds} bed · ` : ''}{sel.branch}{sel.approx ? ' · position from postcode' : ''}</div>
                <div className="hv-patch-stats"><span><b>{sel.enquiries}</b> enquiries</span><span><b>{sel.views}</b> views</span><span><b>{sel.saves}</b> saves</span></div>
                <div style={{ display: 'flex', gap: 14, marginTop: 8 }}><Link className="hv-link" href={`/property/${sel.id}`} target="_blank">View</Link><Link className="hv-link" href={`/dashboard/listings/${sel.id}`}>Edit</Link></div>
              </div>
            </div>
          )}
        </div>
        <aside className="hv-patch-list">
          <div className="hv-eyebrow" style={{ padding: '4px 4px 10px' }}>In this view · {list.length}</div>
          {list.length === 0 && <p className="hv-muted" style={{ padding: 8 }}>Nothing in this part of the map. Zoom out or move it.</p>}
          {list.slice(0, 80).map((p) => (
            <button key={p.id} onClick={() => { setPicked(p.id); setFly({ id: p.id, n: Date.now() }); }} className={`hv-patch-row ${p.id === picked ? 'on' : ''}`}>
              <i style={{ background: colourOf(p.status) }} />
              <span><b>{p.priceLabel}</b><small>{p.address}</small></span>
              <em>{p.enquiries} enq</em>
            </button>
          ))}
        </aside>
      </div>
    </div>
  );
}
