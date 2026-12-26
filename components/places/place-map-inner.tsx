'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function PlaceMapInner({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, { center: [lat, lng], zoom: 12, zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', className: 'hv-tiles-soft' }).addTo(map);
    L.circleMarker([lat, lng], { radius: 8, color: '#ffffff', weight: 3, fillColor: '#124E50', fillOpacity: 1 }).bindTooltip(name).addTo(map);
    return () => { map.remove(); };
  }, [lat, lng, name]);
  return <div ref={el} className="h-[190px] w-full" role="img" aria-label={`Map showing the approximate location of ${name}`} />;
}
