'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BadgeCheck, Check, Globe, Home, Layers, MapPin, PenLine, Phone, X } from 'lucide-react';
import { agencyAddress, hostOf, type Agency } from '@/lib/agency-utils';

type BaseLayer = 'street' | 'light' | 'satellite';
const OSM = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};
const TILES: Record<BaseLayer, { url: string; attribution: string; className?: string }> = {
  street: { ...OSM, className: 'hv-tiles-soft' },
  light: { ...OSM, className: 'hv-tiles-light' },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const short = (s: string) => (s.length > 20 ? `${s.slice(0, 19)}…` : s);

function inPolygon(pt: [number, number], poly: L.LatLng[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].lat, yi = poly[i].lng, xj = poly[j].lat, yj = poly[j].lng;
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export default function AgencyMap({
  agencies,
  highlightedId,
  onHover,
  onAreaChange,
}: {
  agencies: Agency[];
  highlightedId?: string | null;
  onHover?: (id: string | null) => void;
  onAreaChange?: (ids: string[] | null) => void;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const pinsRef = useRef<L.LayerGroup | null>(null);
  const toolLayerRef = useRef<L.LayerGroup | null>(null);
  const areaLayerRef = useRef<L.Polygon | null>(null);
  const fittedKey = useRef('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [base, setBase] = useState<BaseLayer>('street');
  const [layersOpen, setLayersOpen] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [points, setPoints] = useState<L.LatLng[]>([]);
  const [areaIds, setAreaIds] = useState<Set<string> | null>(null);
  const [labels, setLabels] = useState(false); // true when zoomed in enough for name pills

  const drawingRef = useRef(false);
  drawingRef.current = drawing;

  const located = useMemo(() => agencies.filter((a) => a.latitude != null && a.longitude != null), [agencies]);
  const visible = useMemo(() => (areaIds ? located.filter((a) => areaIds.has(a.id)) : located), [located, areaIds]);

  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const map = L.map(elRef.current, { zoomControl: false, center: [52.9, -1.5], zoom: 6 });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);
    pinsRef.current = L.layerGroup().addTo(map);
    toolLayerRef.current = L.layerGroup().addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!drawingRef.current) {
        setSelectedId(null);
        return;
      }
      setPoints((pts) => [...pts, e.latlng]);
    });
    map.on('zoomend', () => setLabels(map.getZoom() >= 12));
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 50);
    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    tileRef.current?.remove();
    const t = TILES[base];
    tileRef.current = L.tileLayer(t.url, { attribution: t.attribution, className: t.className, maxZoom: 19 }).addTo(map);
    tileRef.current.bringToBack();
  }, [base]);

  useEffect(() => {
    const map = mapRef.current;
    const group = pinsRef.current;
    if (!map || !group) return;
    group.clearLayers();
    visible.forEach((a) => {
      const state = a.id === selectedId ? ' hv-selected' : a.id === highlightedId ? ' hv-active' : '';
      const html = labels
        ? `<span class="hv-pin${a.claimed ? '' : ' hv-unclaimed'}${state}">${esc(short(a.name))}${a.listing_count > 0 ? ` · ${a.listing_count}` : ''}</span>`
        : `<span class="hv-dot${a.claimed ? ' hv-claimed' : ''}${state}"></span>`;
      const marker = L.marker([a.latitude as number, a.longitude as number], {
        icon: L.divIcon({ className: 'hv-pin-wrap', html, iconSize: [0, 0] }),
        zIndexOffset: state ? 1000 : a.claimed ? 200 : 0,
      });
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (drawingRef.current) return;
        setSelectedId(a.id);
      });
      marker.on('mouseover', () => onHover?.(a.id));
      marker.on('mouseout', () => onHover?.(null));
      marker.addTo(group);
    });
    const key = visible.map((a) => a.id).sort().join(',');
    if (visible.length && key !== fittedKey.current) {
      fittedKey.current = key;
      map.fitBounds(L.latLngBounds(visible.map((a) => [a.latitude as number, a.longitude as number] as [number, number])), { padding: [60, 60], maxZoom: 14 });
    }
  }, [visible, labels, highlightedId, selectedId, onHover]);

  // draw overlay
  useEffect(() => {
    const layer = toolLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!drawing || points.length === 0) return;
    points.forEach((pt) =>
      L.marker(pt, { icon: L.divIcon({ className: 'hv-pin-wrap', html: '<div class="hv-measure-dot"></div>', iconSize: [10, 10], iconAnchor: [5, 5] }), interactive: false }).addTo(layer),
    );
    (points.length > 2 ? L.polygon(points, { color: '#7c3aed', weight: 2, fillOpacity: 0.12 }) : L.polyline(points, { color: '#7c3aed', weight: 2, dashArray: '6 6' })).addTo(layer);
  }, [points, drawing]);

  const finishDraw = () => {
    const map = mapRef.current;
    if (!map || points.length < 3) return;
    areaLayerRef.current?.remove();
    areaLayerRef.current = L.polygon(points, { color: '#7c3aed', weight: 2, fillOpacity: 0.1 }).addTo(map);
    const ids = located.filter((a) => inPolygon([a.latitude as number, a.longitude as number], points)).map((a) => a.id);
    setAreaIds(new Set(ids));
    onAreaChange?.(ids);
    setDrawing(false);
    setPoints([]);
  };
  const clearArea = () => {
    areaLayerRef.current?.remove();
    areaLayerRef.current = null;
    setAreaIds(null);
    onAreaChange?.(null);
    setSelectedId(null);
  };

  const selected = agencies.find((a) => a.id === selectedId) || null;
  const missing = agencies.length - located.length;
  const btn = 'flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-slate-800 shadow-md ring-1 ring-black/5 transition hover:bg-slate-50';

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-200">
      <div ref={elRef} className="absolute inset-0 z-0" style={{ cursor: drawing ? 'crosshair' : undefined }} />

      <div className="absolute left-1/2 top-3 z-[500] flex -translate-x-1/2 items-center gap-2">
        <button type="button" className={`${btn} ${drawing ? 'ring-2 ring-violet-500' : ''}`} onClick={() => { setSelectedId(null); setPoints([]); setDrawing((d) => !d); setLayersOpen(false); }}>
          <PenLine className="h-3.5 w-3.5" /> Draw your area
        </button>
        {areaIds && (
          <button type="button" className={btn} onClick={clearArea}>
            <X className="h-3.5 w-3.5" /> Clear area
          </button>
        )}
      </div>

      <div className="absolute right-3 top-3 z-[500]">
        <button type="button" className={btn} onClick={() => setLayersOpen((o) => !o)}>
          <Layers className="h-3.5 w-3.5" /> Layers
        </button>
        {layersOpen && (
          <div className="mt-2 w-36 overflow-hidden rounded-xl bg-white text-sm shadow-lg ring-1 ring-black/5">
            {(['street', 'light', 'satellite'] as BaseLayer[]).map((l) => (
              <button key={l} type="button" onClick={() => { setBase(l); setLayersOpen(false); }} className={`block w-full px-4 py-2 text-left capitalize ${base === l ? 'bg-[#124E50] font-semibold text-white' : 'hover:bg-slate-50'}`}>
                {l}
              </button>
            ))}
          </div>
        )}
      </div>

      {drawing && (
        <div className="absolute left-1/2 top-16 z-[500] flex -translate-x-1/2 items-center gap-3 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-lg ring-1 ring-black/5">
          <span>{points.length < 3 ? 'Click the map to outline an area' : `${points.length} points`}</span>
          <button type="button" disabled={points.length < 3} onClick={finishDraw} className="flex items-center gap-1 rounded-full bg-violet-600 px-3 py-1 text-white disabled:opacity-40">
            <Check className="h-3 w-3" /> Finish
          </button>
          {points.length > 0 && <button type="button" onClick={() => setPoints((p) => p.slice(0, -1))} className="text-slate-500 underline">Undo</button>}
          <button type="button" onClick={() => { setDrawing(false); setPoints([]); }} className="text-slate-500 underline">Cancel</button>
        </div>
      )}

      <div className="absolute bottom-3 left-3 z-[500] flex flex-wrap items-center gap-3 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow ring-1 ring-black/5">
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#124E50]" />On Homeverb</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-slate-500" />Not yet claimed</span>
        {missing > 0 && <span className="text-slate-400">{missing} without a location</span>}
      </div>

      {selected && (
        <div className="absolute inset-x-3 bottom-12 z-[600] mx-auto max-w-md rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-black/5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link href={`/estate-agents/${selected.slug}`} className="block truncate text-sm font-bold text-slate-900 hover:text-teal-700">{selected.name}</Link>
              <p className="mt-0.5 flex items-start gap-1 text-xs text-slate-500"><MapPin className="mt-0.5 h-3 w-3 shrink-0" /><span className="line-clamp-2">{agencyAddress(selected)}</span></p>
            </div>
            <button type="button" aria-label="Close" onClick={() => setSelectedId(null)} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            {selected.claimed && <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><BadgeCheck className="h-3.5 w-3.5" />On Homeverb</span>}
            {selected.phone && <a href={`tel:${selected.phone}`} className="inline-flex items-center gap-1 hover:text-teal-700"><Phone className="h-3.5 w-3.5" />{selected.phone}</a>}
            {selected.website && <a href={selected.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-teal-700"><Globe className="h-3.5 w-3.5" />{hostOf(selected.website)}</a>}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-teal-700"><Home className="h-3.5 w-3.5" />{selected.listing_count > 0 ? `${selected.listing_count} ${selected.listing_count === 1 ? 'property' : 'properties'}` : 'No listings yet'}</span>
            <div className="flex items-center gap-3">
              {!selected.claimed && <Link href={`/dashboard/claim?agency=${selected.id}`} className="font-semibold text-slate-600 hover:text-teal-700">Claim this agency</Link>}
              <Link href={`/estate-agents/${selected.slug}`} className="rounded-lg bg-[#124E50] px-3 py-1.5 font-semibold text-white hover:opacity-90">View agent</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
