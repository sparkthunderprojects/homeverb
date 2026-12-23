'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { SaveButton } from '@/components/property/saved-provider';
import { Bed, Bath, Layers, PenLine, Ruler, X, Check } from 'lucide-react';
import type { MapProperty } from '@/components/property/map-view';

type Tool = 'none' | 'draw' | 'measure';
type BaseLayer = 'street' | 'light' | 'satellite';

const OSM = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};
const TILES: Record<BaseLayer, { url: string; attribution: string; className?: string }> = {
  street: { ...OSM, className: 'hv-tiles-soft' },
  // "light" = OSM tiles desaturated via CSS for a calmer, Stayfect-style backdrop
  light: { ...OSM, className: 'hv-tiles-light' },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
};

// Module-level cache so postcode lookups are only made once per session
const geoCache = new Map<string, [number, number] | null>();

async function lookupPostcode(pc: string): Promise<[number, number] | null> {
  const key = pc.trim().toUpperCase();
  if (geoCache.has(key)) return geoCache.get(key)!;
  const isOutcode = !key.includes(' ') && key.length <= 4;
  try {
    const res = await fetch(
      `https://api.postcodes.io/${isOutcode ? 'outcodes' : 'postcodes'}/${encodeURIComponent(key)}`,
    );
    const json = await res.json();
    const r = json?.result;
    const val: [number, number] | null = r && r.latitude != null ? [r.latitude, r.longitude] : null;
    geoCache.set(key, val);
    return val;
  } catch {
    geoCache.set(key, null);
    return null;
  }
}

function formatPrice(p: MapProperty) {
  if (p.display_price && p.display_price.length <= 12) return p.display_price;
  if (p.price) {
    const suffix = p.listing_type === 'rent' ? ' pcm' : '';
    const short =
      p.price >= 1_000_000
        ? `£${(p.price / 1_000_000).toFixed(p.price % 1_000_000 === 0 ? 0 : 2)}m`
        : p.price >= 10_000
        ? `£${Math.round(p.price / 1000)}k`
        : `£${p.price.toLocaleString()}`;
    return `${short}${suffix}`;
  }
  return 'POA';
}

function fullPrice(p: MapProperty) {
  if (p.display_price) return p.display_price;
  if (p.price) return `£${p.price.toLocaleString()}${p.listing_type === 'rent' ? ' pcm' : ''}`;
  return 'POA';
}

function inPolygon(pt: [number, number], poly: L.LatLng[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].lat, yi = poly[i].lng, xj = poly[j].lat, yj = poly[j].lng;
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export default function LeafletMap({
  properties,
  highlightedId,
  onHover,
  onAreaChange,
  areaPolygon,
  onPolygon,
  agents,
  overlayLeft,
  minimal,
}: {
  properties: MapProperty[];
  highlightedId?: string | null;
  onHover?: (id: string | null) => void;
  onAreaChange?: (ids: string[] | null) => void;
  /** The drawn search area currently in the URL; drawn on the map and used for a real search on the server */
  areaPolygon?: [number, number][] | null;
  onPolygon?: (pts: [number, number][] | null) => void;
  /** Estate agents near the search, shown as their own pins */
  agents?: { slug: string; name: string; street: string | null; city: string | null; postcode: string | null; claimed: boolean; listing_count: number; miles: number; lat: number; lng: number }[];
  overlayLeft?: React.ReactNode;
  minimal?: boolean;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const pinsRef = useRef<L.LayerGroup | null>(null);
  const toolLayerRef = useRef<L.LayerGroup | null>(null);
  const areaLayerRef = useRef<L.Polygon | null>(null);
  const fittedKey = useRef<string>('');
  const drawnKey = useRef<string>('');
  const agentLayerRef = useRef<L.LayerGroup | null>(null);
  const [showAgents, setShowAgents] = useState(true);

  const [coords, setCoords] = useState<Record<string, [number, number]>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [base, setBase] = useState<BaseLayer>('street');
  const [layersOpen, setLayersOpen] = useState(false);
  const [tool, setTool] = useState<Tool>('none');
  const [points, setPoints] = useState<L.LatLng[]>([]);
  const [areaIds, setAreaIds] = useState<Set<string> | null>(null);

  const toolRef = useRef<Tool>('none');
  toolRef.current = tool;

  // Resolve coordinates: stored lat/lng first, then postcode lookup for the rest
  useEffect(() => {
    let cancelled = false;
    const next: Record<string, [number, number]> = {};
    const missing: MapProperty[] = [];
    for (const p of properties) {
      if (p.latitude != null && p.longitude != null) next[p.id] = [p.latitude, p.longitude];
      else if (p.postcode) missing.push(p);
    }
    setCoords((c) => ({ ...c, ...next }));
    (async () => {
      for (const p of missing) {
        const hit = await lookupPostcode(p.postcode!);
        if (cancelled) return;
        if (hit) {
          // tiny deterministic jitter so listings sharing a postcode don't stack exactly
          let h = 0;
          for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) | 0;
          const j = (n: number) => ((((h >> n) & 255) / 255) - 0.5) * 0.004;
          setCoords((c) => ({ ...c, [p.id]: [hit[0] + j(0), hit[1] + j(8)] }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [properties]);

  // Init map once
  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const map = L.map(elRef.current, { zoomControl: false, center: [53.48, -2.24], zoom: 11 });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);
    agentLayerRef.current = L.layerGroup().addTo(map);
    pinsRef.current = L.layerGroup().addTo(map);
    toolLayerRef.current = L.layerGroup().addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (toolRef.current === 'none') {
        setSelectedId(null);
        return;
      }
      setPoints((pts) => [...pts, e.latlng]);
    });
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 50);
    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
    };
  }, []);

  // Base layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    tileRef.current?.remove();
    const t = TILES[base];
    tileRef.current = L.tileLayer(t.url, {
      attribution: t.attribution,
      className: t.className,
      maxZoom: 19,
    }).addTo(map);
    tileRef.current.bringToBack();
  }, [base]);

  const visible = useMemo(
    () => properties.filter((p) => coords[p.id] && (!areaIds || areaIds.has(p.id))),
    [properties, coords, areaIds],
  );

  // Pins
  useEffect(() => {
    const map = mapRef.current;
    const group = pinsRef.current;
    if (!map || !group) return;
    group.clearLayers();
    visible.forEach((p) => {
      const cls =
        'hv-pin' + (p.id === selectedId ? ' hv-selected' : p.id === highlightedId ? ' hv-active' : '');
      const marker = L.marker(coords[p.id], {
        icon: L.divIcon({
          className: 'hv-pin-wrap',
          html: `<span class="${cls}">${formatPrice(p)}</span>`,
          iconSize: [0, 0],
        }),
        zIndexOffset: p.id === selectedId || p.id === highlightedId ? 1000 : 0,
      });
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (toolRef.current !== 'none') return;
        setSelectedId(p.id);
      });
      marker.on('mouseover', () => onHover?.(p.id));
      marker.on('mouseout', () => onHover?.(null));
      marker.addTo(group);
    });
    // fit to results when the set of results changes (not on hover)
    const key = visible.map((p) => p.id).sort().join(',');
    if (visible.length && key !== fittedKey.current) {
      fittedKey.current = key;
      const b = L.latLngBounds(visible.map((p) => coords[p.id]));
      map.fitBounds(b, { padding: [60, 60], maxZoom: 15 });
    }
  }, [visible, coords, highlightedId, selectedId, onHover]);

  // Estate agent pins (smaller, navy, drawn under the property pins)
  useEffect(() => {
    const group = agentLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showAgents || !agents?.length) return;
    const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
    agents.forEach((a) => {
      if (!Number.isFinite(a.lat) || !Number.isFinite(a.lng)) return;
      const addr = [a.street, a.city].filter(Boolean).join(', ') || a.postcode || '';
      const html =
        `<div style="font-family:system-ui,sans-serif;min-width:170px">` +
        `<div style="font-weight:700;font-size:13px;color:#0f172a">${esc(a.name)}</div>` +
        (addr ? `<div style="font-size:12px;color:#64748b;margin-top:2px">${esc(addr)}</div>` : '') +
        (a.listing_count > 0 ? `<div style="font-size:12px;color:#115e59;margin-top:4px">${a.listing_count} ${a.listing_count === 1 ? 'property' : 'properties'} on Homeverb</div>` : '') +
        `<a href="/estate-agents/${encodeURIComponent(a.slug)}" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:600;color:#124E50">View agent</a></div>`;
      L.marker([a.lat, a.lng], {
        icon: L.divIcon({
          className: 'hv-pin-wrap',
          html: '<span class="hv-agent-pin" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/></svg></span>',
          iconSize: [0, 0],
        }),
        zIndexOffset: -500,
        title: a.name,
      })
        .bindPopup(html, { closeButton: false, offset: [0, -8] })
        .addTo(group);
    });
  }, [agents, showAgents]);

  // Draw / measure overlays
  useEffect(() => {
    const layer = toolLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (tool === 'none' || points.length === 0) return;
    points.forEach((pt) =>
      L.marker(pt, { icon: L.divIcon({ className: 'hv-pin-wrap', html: '<div class="hv-measure-dot"></div>', iconSize: [10, 10], iconAnchor: [5, 5] }), interactive: false }).addTo(layer),
    );
    if (tool === 'draw') {
      (points.length > 2 ? L.polygon(points, { color: '#7c3aed', weight: 2, fillOpacity: 0.12 }) : L.polyline(points, { color: '#7c3aed', weight: 2, dashArray: '6 6' })).addTo(layer);
    } else {
      L.polyline(points, { color: '#124E50', weight: 3 }).addTo(layer);
    }
  }, [points, tool]);

  const measureMeters = useMemo(() => {
    let d = 0;
    for (let i = 1; i < points.length; i++) d += points[i - 1].distanceTo(points[i]);
    return d;
  }, [points]);

  // Keep the drawn shape in step with the URL (shared links, back button, clear)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || areaPolygon === undefined) return;
    const key = areaPolygon ? areaPolygon.map((q) => `${q[0].toFixed(4)},${q[1].toFixed(4)}`).join(';') : '';
    if (key === drawnKey.current && (key === '' || areaLayerRef.current)) return;
    areaLayerRef.current?.remove();
    areaLayerRef.current = null;
    drawnKey.current = key;
    if (areaPolygon) {
      const poly = L.polygon(areaPolygon, { color: '#7c3aed', weight: 2, fillOpacity: 0.1 }).addTo(map);
      areaLayerRef.current = poly;
      map.fitBounds(poly.getBounds(), { padding: [40, 40] });
    }
  }, [areaPolygon]);

  const finishDraw = () => {
    const map = mapRef.current;
    if (!map || points.length < 3) return;
    areaLayerRef.current?.remove();
    areaLayerRef.current = L.polygon(points, { color: '#7c3aed', weight: 2, fillOpacity: 0.1 }).addTo(map);
    if (onPolygon) {
      // real search: the shape goes into the URL and the server returns every home inside it
      const pts = points.map((pt) => [pt.lat, pt.lng] as [number, number]);
      drawnKey.current = pts.map((q) => `${q[0].toFixed(4)},${q[1].toFixed(4)}`).join(';');
      onPolygon(pts);
    } else {
      const ids = properties.filter((p) => coords[p.id] && inPolygon(coords[p.id], points)).map((p) => p.id);
      setAreaIds(new Set(ids));
      onAreaChange?.(ids);
    }
    setTool('none');
    setPoints([]);
  };

  const clearArea = () => {
    areaLayerRef.current?.remove();
    areaLayerRef.current = null;
    setAreaIds(null);
    onAreaChange?.(null);
    drawnKey.current = '';
    onPolygon?.(null);
    setSelectedId(null);
  };

  const startTool = (t: Tool) => {
    setSelectedId(null);
    setPoints([]);
    setTool((cur) => (cur === t ? 'none' : t));
    setLayersOpen(false);
  };

  const selected = properties.find((p) => p.id === selectedId) || null;
  const selImg = selected ? selected.images?.slice().sort((a, b) => a.position - b.position)[0]?.url : null;
  const missingCount = properties.length - properties.filter((p) => coords[p.id]).length;

  const btn =
    'flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-slate-800 shadow-md ring-1 ring-black/5 transition hover:bg-slate-50';

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-200">
      <div ref={elRef} className="absolute inset-0 z-0" style={{ cursor: tool !== 'none' ? 'crosshair' : undefined }} />

      {/* top-left slot (e.g. back to list / filters) */}
      {overlayLeft && <div className="absolute left-3 top-3 z-[500] flex items-center gap-2">{overlayLeft}</div>}

      {/* top-centre tools */}
      <div className={`absolute left-1/2 top-3 z-[500] -translate-x-1/2 items-center gap-2 ${minimal ? 'hidden' : 'flex'}`}>
        <button type="button" className={`${btn} ${tool === 'draw' ? 'ring-2 ring-violet-500' : ''}`} onClick={() => startTool('draw')}>
          <PenLine className="h-3.5 w-3.5" /> Draw your area
        </button>
        <button type="button" className={`${btn} ${tool === 'measure' ? 'ring-2 ring-teal-600' : ''}`} onClick={() => startTool('measure')}>
          <Ruler className="h-3.5 w-3.5" /> Measure
        </button>
        {agents && agents.length > 0 && (
          <button type="button" className={`${btn} ${showAgents ? 'ring-2 ring-slate-700' : ''}`} onClick={() => setShowAgents((v) => !v)} aria-pressed={showAgents}>
            Agents ({agents.length})
          </button>
        )}
        {(areaIds || (areaPolygon && areaPolygon.length > 2)) && (
          <button type="button" className={btn} onClick={clearArea}>
            <X className="h-3.5 w-3.5" /> Clear area
          </button>
        )}
      </div>

      {/* layers */}
      <div className="absolute right-3 top-3 z-[500]">
        <button type="button" className={btn} onClick={() => setLayersOpen((o) => !o)}>
          <Layers className="h-3.5 w-3.5" /> Layers
        </button>
        {layersOpen && (
          <div className="mt-2 w-36 overflow-hidden rounded-xl bg-white text-sm shadow-lg ring-1 ring-black/5">
            {(['street', 'light', 'satellite'] as BaseLayer[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => {
                  setBase(l);
                  setLayersOpen(false);
                }}
                className={`block w-full px-4 py-2 text-left capitalize ${base === l ? 'bg-[#124E50] font-semibold text-white' : 'hover:bg-slate-50'}`}
              >
                {l}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* tool hint bar */}
      {tool !== 'none' && (
        <div className="absolute left-1/2 top-16 z-[500] flex -translate-x-1/2 items-center gap-3 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-lg ring-1 ring-black/5">
          {tool === 'draw' ? (
            <>
              <span>{points.length < 3 ? 'Click the map to outline an area' : `${points.length} points`}</span>
              <button type="button" disabled={points.length < 3} onClick={finishDraw} className="flex items-center gap-1 rounded-full bg-violet-600 px-3 py-1 text-white disabled:opacity-40">
                <Check className="h-3 w-3" /> Finish
              </button>
            </>
          ) : (
            <span>
              {points.length < 2
                ? 'Click points to measure a distance'
                : `${(measureMeters / 1000).toFixed(2)} km · ${(measureMeters / 1609.344).toFixed(2)} mi`}
            </span>
          )}
          {points.length > 0 && (
            <button type="button" onClick={() => setPoints((p) => p.slice(0, -1))} className="text-slate-500 underline">
              Undo
            </button>
          )}
          <button type="button" onClick={() => { setTool('none'); setPoints([]); }} className="text-slate-500 underline">
            Cancel
          </button>
        </div>
      )}

      {missingCount > 0 && (
        <div className="absolute bottom-3 left-3 z-[500] rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-600 shadow ring-1 ring-black/5">
          {missingCount} listing{missingCount === 1 ? '' : 's'} without a location
        </div>
      )}

      {/* selected property card */}
      {selected && (
        <div className="absolute inset-x-3 bottom-8 z-[600] mx-auto flex max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5">
          <div className="h-auto w-36 shrink-0 bg-slate-200 sm:w-44">
            {selImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selImg} alt={selected.title || 'Property'} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center p-2 text-center text-[11px] font-medium text-slate-500">Photos coming soon</div>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">{selected.title || selected.address_line_1}</p>
                <p className="truncate text-xs text-slate-500">
                  {[selected.town, selected.postcode].filter(Boolean).join(', ')}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <SaveButton id={selected.id} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100" />
                <button type="button" aria-label="Close" onClick={() => setSelectedId(null)} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-600">
              {selected.bedrooms != null && (
                <span className="inline-flex items-center gap-1"><Bed className="h-3.5 w-3.5" />{selected.bedrooms}</span>
              )}
              {selected.bathrooms != null && (
                <span className="inline-flex items-center gap-1"><Bath className="h-3.5 w-3.5" />{selected.bathrooms}</span>
              )}
              {selected.property_type && <span className="capitalize">{selected.property_type.replace(/-/g, ' ')}</span>}
            </div>
            <div className="mt-auto flex items-end justify-between pt-3">
              <p className="text-lg font-extrabold text-slate-900">{fullPrice(selected)}</p>
              <Link href={`/properties/${selected.id}`} className="rounded-lg bg-[#D9A41E] px-4 py-2 text-xs font-bold text-slate-900 transition hover:brightness-95">
                View property
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
