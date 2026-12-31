'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

type Pt = { name: string; lat: number; lng: number };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export default function DirectoryMap({ items, center, centerName, hovered, onHover }: { items: Pt[]; center: [number, number]; centerName: string; hovered: number | null; onHover: (i: number | null) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const group = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current || mapRef.current) return;
    const map = L.map(el.current, { center, zoom: 13 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19 }).addTo(map);
    group.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 50);
    return () => { map.remove(); mapRef.current = null; };
  }, [center]);

  useEffect(() => {
    const map = mapRef.current, g = group.current;
    if (!map || !g) return;
    g.clearLayers();
    L.marker(center, { icon: L.divIcon({ className: '', html: `<span style="display:block;transform:translate(-50%,-50%);background:#0d3a3c;color:#fff;font:700 11px/1 Inter,system-ui,sans-serif;padding:4px 8px;border-radius:4px;white-space:nowrap">${esc(centerName)} centre</span>`, iconSize: [0, 0] }), interactive: false, zIndexOffset: -100 }).addTo(g);
    const pts: [number, number][] = [center];
    items.forEach((it, i) => {
      const on = hovered === i;
      const m = L.marker([it.lat, it.lng], { icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<span style="display:flex;align-items:center;justify-content:center;transform:translate(-50%,-50%);width:${on ? 34 : 30}px;height:${on ? 34 : 30}px;border-radius:50%;background:${on ? '#0f5f62' : '#d9a41e'};color:${on ? '#fff' : '#111'};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);font:800 13px/1 Inter,system-ui,sans-serif">${i + 1}</span>` }), zIndexOffset: on ? 1000 : 0 });
      m.bindPopup(`<strong>${esc(it.name)}</strong>`);
      m.on('mouseover', () => onHover(i));
      m.on('mouseout', () => onHover(null));
      m.addTo(g);
      pts.push([it.lat, it.lng]);
    });
    if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 15 });
  }, [items, center, centerName, hovered, onHover]);

  return <div ref={el} className="h-full min-h-[460px] w-full" />;
}
