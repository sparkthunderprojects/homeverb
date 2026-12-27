'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export type DayStop = { n: number; lat: number; lng: number; label: string };

/** Map for the viewing day: numbered stops, the start place and the road route between them. */
export default function ViewingDayMap({ stops, start, startLabel, lines, estimated }: { stops: DayStop[]; start: [number, number] | null; startLabel: string; lines: [number, number][][]; estimated: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current || mapRef.current) return;
    const map = L.map(el.current, { zoomControl: true, center: [52.5, -1.5], zoom: 6 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { className: 'hv-tiles-soft', maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    layer.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 120);
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current; const g = layer.current;
    if (!map || !g) return;
    g.clearLayers();
    const pts: [number, number][] = [];
    for (const l of lines) {
      if (l.length > 1) L.polyline(l, { color: '#124E50', weight: 5, opacity: 0.9, lineCap: 'round', dashArray: estimated ? '2 9' : undefined }).addTo(g);
      pts.push(...l);
    }
    const num = (n: number) => L.divIcon({ className: 'hv-pin-wrap', iconSize: [0, 0], html: `<span style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:#124E50;color:#fff;font:700 13px Inter,system-ui,sans-serif;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);transform:translate(-50%,-50%)">${n}</span>` });
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
    if (start) {
      L.marker(start, { interactive: false, icon: L.divIcon({ className: 'hv-pin-wrap', iconSize: [0, 0], html: `<span style="display:block;white-space:nowrap;background:#0f172a;color:#fff;font:700 12px Inter,system-ui,sans-serif;padding:5px 10px;border-radius:6px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);transform:translate(-50%,-50%)">${esc(startLabel)}</span>` }) }).addTo(g);
      pts.push(start);
    }
    for (const s of stops) { L.marker([s.lat, s.lng], { icon: num(s.n), title: s.label }).addTo(g); pts.push([s.lat, s.lng]); }
    if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [50, 50] });
    else if (pts.length === 1) map.setView(pts[0], 14);
  }, [stops, start, startLabel, lines, estimated]);

  return <div ref={el} className="h-full w-full" />;
}
