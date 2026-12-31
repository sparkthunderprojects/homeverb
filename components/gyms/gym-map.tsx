'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { gymAddress, gymHost, safeUrl, type Gym } from '@/lib/gym-utils';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export default function GymMap({ gyms, highlightedId, onHover }: { gyms: Gym[]; highlightedId?: string | null; onHover?: (id: string | null) => void }) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const groupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const map = L.map(elRef.current, { center: [52.9, -1.5], zoom: 6 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    groupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 50);
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current, group = groupRef.current;
    if (!map || !group) return;
    group.clearLayers();
    const pts: [number, number][] = [];
    gyms.forEach((g) => {
      if (g.latitude == null || g.longitude == null) return;
      const ll: [number, number] = [Number(g.latitude), Number(g.longitude)];
      pts.push(ll);
      const url = safeUrl(g.website);
      const html = `<span class="hv-dot${g.id === highlightedId ? ' hv-active' : ''}"></span>`;
      const m = L.marker(ll, { icon: L.divIcon({ className: 'hv-pin-wrap', html, iconSize: [0, 0] }), zIndexOffset: g.id === highlightedId ? 1000 : 0 });
      m.bindPopup(
        `<strong>${esc(g.name)}</strong><br/>${esc(gymAddress(g))}` +
          (g.phone ? `<br/>${esc(g.phone)}` : '') +
          (url ? `<br/><a href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(gymHost(url))}</a>` : ''),
      );
      m.on('mouseover', () => onHover?.(g.id));
      m.on('mouseout', () => onHover?.(null));
      m.addTo(group);
    });
    if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 14 });
  }, [gyms, highlightedId, onHover]);

  return <div ref={elRef} className="h-full min-h-[360px] w-full" />;
}
