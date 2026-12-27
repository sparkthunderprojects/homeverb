'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/** Small map that draws one route and its two ends. */
export default function RouteMap({ coords, from, to }: { coords: [number, number][]; from: [number, number] | null; to: [number, number] }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current || mapRef.current) return;
    const map = L.map(el.current, { zoomControl: true, center: to, zoom: 14 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { className: 'hv-tiles-soft', maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    layer.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 120);
    return () => { map.remove(); mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current; const g = layer.current;
    if (!map || !g) return;
    g.clearLayers();
    const dot = (c: string) => L.divIcon({ className: 'hv-pin-wrap', html: `<span style="display:block;width:16px;height:16px;border-radius:50%;background:${c};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);transform:translate(-50%,-50%)"></span>`, iconSize: [0, 0] });
    L.marker(to, { icon: dot('#124E50'), interactive: false }).addTo(g);
    if (from) L.marker(from, { icon: dot('#D9A41E'), interactive: false }).addTo(g);
    if (coords.length > 1) {
      const line = L.polyline(coords, { color: '#124E50', weight: 5, opacity: 0.9 }).addTo(g);
      map.fitBounds(line.getBounds(), { padding: [30, 30] });
    } else if (from) {
      map.fitBounds(L.latLngBounds([from, to]), { padding: [40, 40] });
    } else map.setView(to, 14);
  }, [coords, from, to]);

  return <div ref={el} className="h-full w-full" />;
}
