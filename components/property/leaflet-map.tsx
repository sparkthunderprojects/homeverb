'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { SaveButton } from '@/components/property/saved-provider';
import { AgentQuickView } from '@/components/property/agent-quick-view';
import type { NearbyAgent } from '@/components/property/nearby-agents';
import { Bed, Bath, Layers, PenLine, Ruler, X, Check } from 'lucide-react';
import type { MapProperty } from '@/components/property/map-view';
import { geocodeUK } from '@/lib/property-utils';
import { placesInBounds, supermarketsInBounds, type Place, type PlaceKind } from '@/lib/places';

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

type Detail = 'crime' | 'noise' | 'air' | 'cycling' | 'stations' | 'schools' | 'gps' | 'hospitals' | 'dentists' | 'pharmacies' | 'mosques' | 'churches' | 'hindu' | 'sikh' | 'jewish' | 'buddhist' | 'otherfaiths' | 'supermarkets' | 'flood' | 'listed' | 'conservation' | 'jobs';
const DETAIL_GROUPS: { title: string; items: { id: Detail; label: string; blurb: string; colour: string }[] }[] = [
  {
    title: 'Map details',
    items: [
      { id: 'crime', label: 'Crime', blurb: 'Reported crimes by street (zoom in)', colour: '#dc2626' },
      { id: 'noise', label: 'Road noise', blurb: 'Modelled road noise, England', colour: '#ea580c' },
      { id: 'air', label: 'Air quality', blurb: 'Nitrogen dioxide, yearly average', colour: '#4f46e5' },
      { id: 'cycling', label: 'Cycling', blurb: 'Cycle routes and lanes', colour: '#0d9488' },
    ],
  },
  {
    title: 'Nearby places',
    items: [
      { id: 'stations', label: 'Train and tube stations', blurb: 'Rail, underground, tram and metro', colour: '#2563eb' },
      { id: 'schools', label: 'Schools', blurb: 'Primary, secondary and more', colour: '#d97706' },
      { id: 'gps', label: 'GP surgeries', blurb: 'NHS GP practices', colour: '#059669' },
      { id: 'hospitals', label: 'Hospitals', blurb: 'NHS and private hospital sites', colour: '#e11d48' },
      { id: 'dentists', label: 'Dentists', blurb: 'Dental practices, zoom in', colour: '#0e7490' },
      { id: 'pharmacies', label: 'Pharmacies', blurb: 'NHS community pharmacies, zoom in', colour: '#16a34a' },
      { id: 'supermarkets', label: 'Supermarkets', blurb: 'From OpenStreetMap, zoom in', colour: '#0891b2' },
      { id: 'jobs', label: 'Jobs', blurb: 'Reed jobs by town', colour: '#7c3aed' },
    ],
  },
  {
    title: 'Places of worship',
    items: [
      { id: 'mosques', label: 'Mosques', blurb: 'From MuslimsInBritain.org, zoom in', colour: '#047857' },
      { id: 'churches', label: 'Churches', blurb: 'From OpenStreetMap, zoom in', colour: '#78350f' },
      { id: 'hindu', label: 'Hindu temples', blurb: 'From OpenStreetMap, zoom in', colour: '#ea580c' },
      { id: 'sikh', label: 'Sikh gurdwaras', blurb: 'From OpenStreetMap, zoom in', colour: '#1d4ed8' },
      { id: 'jewish', label: 'Synagogues', blurb: 'From OpenStreetMap, zoom in', colour: '#0369a1' },
      { id: 'buddhist', label: 'Buddhist temples', blurb: 'From OpenStreetMap, zoom in', colour: '#ca8a04' },
      { id: 'otherfaiths', label: 'Jain and Baha\'i', blurb: 'From OpenStreetMap, zoom in', colour: '#9333ea' },
    ],
  },
  {
    title: 'Planning and risk',
    items: [
      { id: 'flood', label: 'Flood zones', blurb: 'Rivers and sea, zones 2 and 3', colour: '#2563eb' },
      { id: 'listed', label: 'Listed buildings', blurb: 'Grades I, II* and II', colour: '#92400e' },
      { id: 'conservation', label: 'Conservation areas', blurb: 'Only where councils publish them', colour: '#a16207' },
    ],
  },
];
const ALL_OFF: Record<Detail, boolean> = { crime: false, noise: false, air: false, cycling: false, stations: false, schools: false, gps: false, hospitals: false, dentists: false, pharmacies: false, mosques: false, churches: false, hindu: false, sikh: false, jewish: false, buddhist: false, otherfaiths: false, supermarkets: false, flood: false, listed: false, conservation: false, jobs: false };
type PlaceKey = PlaceKind | 'supermarkets';
const PLACE_STYLE: Record<PlaceKey, { colour: string; minZoom: number; label: string; glyph: string }> = {
  stations: { colour: '#2563eb', minZoom: 11, label: 'Stations', glyph: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/>' },
  schools: { colour: '#d97706', minZoom: 13, label: 'Schools', glyph: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>' },
  gps: { colour: '#059669', minZoom: 13, label: 'GP surgeries', glyph: '<path d="M12 5v14M5 12h14"/>' },
  hospitals: { colour: '#e11d48', minZoom: 11, label: 'Hospitals', glyph: '<path d="M7 5v14M17 5v14M7 12h10"/>' },
  dentists: { colour: '#0e7490', minZoom: 13, label: 'Dentists', glyph: '<path d="M7 4c-2 0-3 2-3 4 0 3 2 4 2 8 0 2 1 4 2 4s1-3 4-3 3 3 4 3 2-2 2-4c0-4 2-5 2-8 0-2-1-4-3-4-2 0-3 1-5 1S9 4 7 4z"/>' },
  pharmacies: { colour: '#16a34a', minZoom: 13, label: 'Pharmacies', glyph: '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>' },
  mosques: { colour: '#047857', minZoom: 12, label: 'Mosques', glyph: '<path d="M4 21v-9a8 8 0 0 1 16 0v9"/><path d="M12 4V2M9 21v-5a3 3 0 0 1 6 0v5"/>' },
  churches: { colour: '#78350f', minZoom: 14, label: 'Churches', glyph: '<path d="M12 3v18M7 8h10"/>' },
  hindu: { colour: '#ea580c', minZoom: 12, label: 'Hindu temples', glyph: '<path d="M12 3l5 6H7zM6 21V9M18 21V9M4 21h16"/>' },
  sikh: { colour: '#1d4ed8', minZoom: 12, label: 'Sikh gurdwaras', glyph: '<path d="M12 3v4M7 21V11l5-4 5 4v10M4 21h16"/>' },
  jewish: { colour: '#0369a1', minZoom: 12, label: 'Synagogues', glyph: '<path d="M12 4l7 12H5zM12 20L5 8h14z"/>' },
  buddhist: { colour: '#ca8a04', minZoom: 12, label: 'Buddhist temples', glyph: '<path d="M12 5c2 3 2 6 0 9-2-3-2-6 0-9zM4 12c3 0 6 2 8 6M20 12c-3 0-6 2-8 6"/>' },
  otherfaiths: { colour: '#9333ea', minZoom: 12, label: 'Jain and Baha\'i', glyph: '<circle cx="12" cy="12" r="6"/>' },
  supermarkets: { colour: '#0891b2', minZoom: 14, label: 'Supermarkets', glyph: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h3l2.5 11h10l2-8H7"/>' },
};
const PLACE_MAX = 250;
const jobTownCache = new Map<string, Promise<{ lat: number; lng: number } | null>>();
type LayerInfo = { status: 'zoom' | 'loading' | 'ok' | 'error'; count?: number; capped?: boolean };
const PLANNING: Record<'flood' | 'listed' | 'conservation', { dataset: string; minZoom: number; limit: number }> = {
  flood: { dataset: 'flood-risk-zone', minZoom: 14, limit: 500 },
  listed: { dataset: 'listed-building', minZoom: 15, limit: 500 },
  conservation: { dataset: 'conservation-area', minZoom: 13, limit: 200 },
};
const escHtml = (t: string) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const NOISE_WMS = 'https://environment.data.gov.uk/spatialdata/road-noise-all-metrics-england-round-4/wms';
const AIR_WMS = 'https://ukair.maps.rcdo.co.uk/ukairserver/services/aq_amb_2024/NO2_viridis/MapServer/WMSServer';
const CYCLE_TILES = 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png';
const CRIME_MIN_ZOOM = 14;
let crimeMonthCache: string | null = null;
async function latestCrimeMonth(): Promise<string> {
  if (crimeMonthCache) return crimeMonthCache;
  const r = await fetch('https://data.police.uk/api/crime-last-updated');
  const j: any = await r.json();
  crimeMonthCache = String(j.date).slice(0, 7);
  return crimeMonthCache;
}
const prettyMonth = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const prettyCat = (c: string) => c.replace(/-/g, ' ').replace(/^./, (x) => x.toUpperCase());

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
  areaKind,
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
  /** 'journey' draws the reachable area in brand teal, dashed */
  areaKind?: 'drawn' | 'journey';
  onPolygon?: (pts: [number, number][] | null) => void;
  /** Estate agents near the search, shown as their own pins */
  agents?: NearbyAgent[];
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
  const [quickAgent, setQuickAgent] = useState<NearbyAgent | null>(null);

  const [coords, setCoords] = useState<Record<string, [number, number]>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [base, setBase] = useState<BaseLayer>('street');
  const [layersOpen, setLayersOpen] = useState(false);
  const [details, setDetails] = useState<Record<Detail, boolean>>(ALL_OFF);
  const [crimeInfo, setCrimeInfo] = useState<{ status: 'idle' | 'zoom' | 'loading' | 'ok' | 'toolarge' | 'error'; count?: number; month?: string }>({ status: 'idle' });
  const overlayRefs = useRef<Partial<Record<Detail, L.Layer>>>({});
  const crimeLayerRef = useRef<L.LayerGroup | null>(null);
  const placeLayerRef = useRef<L.LayerGroup | null>(null);
  const jobsLayerRef = useRef<L.LayerGroup | null>(null);
  const planLayerRefs = useRef<Partial<Record<'flood' | 'listed' | 'conservation', L.LayerGroup>>>({});
  const [layerInfo, setLayerInfo] = useState<Partial<Record<Detail, LayerInfo>>>({});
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
    const map = L.map(elRef.current, { zoomControl: false, center: [53.48, -2.24], zoom: 11, scrollWheelZoom: !minimal });
    if (minimal) {
      // on a listing page the wheel scrolls the page; it only zooms the map after you click into it
      map.on('click', () => map.scrollWheelZoom.enable());
      map.on('mouseout', () => map.scrollWheelZoom.disable());
    }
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

  // Map details: government map tiles (noise, air quality) and cycling tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const make = (id: Detail): L.Layer | null => {
      if (id === 'noise')
        return L.tileLayer.wms(NOISE_WMS, { layers: 'Road_Noise_Lden_England_Round_4_All', format: 'image/png', transparent: true, version: '1.3.0', opacity: 0.7, attribution: 'Road noise &copy; Defra (OGL)' });
      if (id === 'air')
        return L.tileLayer.wms(AIR_WMS, { layers: '24', format: 'image/png', transparent: true, version: '1.3.0', opacity: 0.5, attribution: 'Air quality &copy; Defra UK-AIR (OGL)' });
      if (id === 'cycling')
        return L.tileLayer(CYCLE_TILES, { maxZoom: 20, subdomains: 'abc', opacity: 0.85, attribution: '<a href="https://www.cyclosm.org">CyclOSM</a> | Map data &copy; OpenStreetMap contributors' });
      return null;
    };
    (['noise', 'air', 'cycling'] as Detail[]).forEach((id) => {
      const have = overlayRefs.current[id];
      if (details[id] && !have) {
        const layer = make(id);
        if (layer) {
          layer.addTo(map);
          overlayRefs.current[id] = layer;
        }
      } else if (!details[id] && have) {
        have.remove();
        delete overlayRefs.current[id];
      }
    });
    tileRef.current?.bringToBack();
  }, [details]);

  // Crime: police.uk street-level crimes inside the visible map, redrawn as the map moves
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!crimeLayerRef.current) crimeLayerRef.current = L.layerGroup().addTo(map);
    const layer = crimeLayerRef.current;
    if (!details.crime) {
      layer.clearLayers();
      setCrimeInfo({ status: 'idle' });
      return;
    }
    let ctl: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const load = async () => {
      if (map.getZoom() < CRIME_MIN_ZOOM) {
        layer.clearLayers();
        setCrimeInfo({ status: 'zoom' });
        return;
      }
      ctl?.abort();
      ctl = new AbortController();
      setCrimeInfo((c) => ({ ...c, status: 'loading' }));
      try {
        const month = await latestCrimeMonth();
        const b = map.getBounds();
        const poly = [`${b.getNorth()},${b.getWest()}`, `${b.getNorth()},${b.getEast()}`, `${b.getSouth()},${b.getEast()}`, `${b.getSouth()},${b.getWest()}`].join(':');
        const r = await fetch(`https://data.police.uk/api/crimes-street/all-crime?poly=${poly}&date=${month}`, { signal: ctl.signal });
        if (r.status === 503) {
          layer.clearLayers();
          setCrimeInfo({ status: 'toolarge', month });
          return;
        }
        if (!r.ok) throw new Error(String(r.status));
        const rows: any[] = await r.json();
        const spots = new Map<string, { lat: number; lng: number; street: string; n: number; cats: Map<string, number> }>();
        for (const c of rows) {
          const key = `${c.location.latitude},${c.location.longitude}`;
          let sp = spots.get(key);
          if (!sp) spots.set(key, (sp = { lat: Number(c.location.latitude), lng: Number(c.location.longitude), street: c.location.street?.name || '', n: 0, cats: new Map() }));
          sp.n++;
          sp.cats.set(c.category, (sp.cats.get(c.category) || 0) + 1);
        }
        layer.clearLayers();
        spots.forEach((sp) => {
          const colour = sp.n >= 15 ? '#991b1b' : sp.n >= 8 ? '#dc2626' : sp.n >= 4 ? '#f97316' : '#fbbf24';
          const top = Array.from(sp.cats.entries()).sort((a, c) => c[1] - a[1]).slice(0, 3).map(([k, v]) => `${prettyCat(k)} (${v})`).join('<br>');
          L.circleMarker([sp.lat, sp.lng], { radius: 6 + Math.min(16, Math.sqrt(sp.n) * 3), color: '#fff', weight: 1, fillColor: colour, fillOpacity: 0.7 })
            .bindTooltip(`<b>${sp.n} ${sp.n === 1 ? 'crime' : 'crimes'}</b> ${sp.street ? sp.street.replace(/[<>&]/g, '') : ''}<br>${top}`, { direction: 'top' })
            .addTo(layer);
        });
        setCrimeInfo({ status: 'ok', count: rows.length, month });
      } catch (e: any) {
        if (e?.name !== 'AbortError') setCrimeInfo({ status: 'error' });
      }
    };
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(load, 450);
    };
    map.on('moveend', soon);
    load();
    return () => {
      map.off('moveend', soon);
      if (timer) clearTimeout(timer);
      ctl?.abort();
    };
  }, [details.crime]);

  // Nearby places: static open data (stations, schools, GPs, hospitals, dentists) and live supermarkets
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!placeLayerRef.current) placeLayerRef.current = L.layerGroup().addTo(map);
    const group = placeLayerRef.current;
    const kinds = (Object.keys(PLACE_STYLE) as PlaceKey[]).filter((k) => details[k]);
    if (!kinds.length) {
      group.clearLayers();
      setLayerInfo((cur) => {
        const next = { ...cur };
        (Object.keys(PLACE_STYLE) as PlaceKey[]).forEach((k) => delete next[k]);
        return next;
      });
      return;
    }
    let ctl: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const load = async () => {
      ctl?.abort();
      const mine = (ctl = new AbortController());
      const z = map.getZoom();
      const b = map.getBounds();
      const bounds = { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() };
      const c = map.getCenter();
      const info: Partial<Record<Detail, LayerInfo>> = {};
      const shown: Place[] = [];
      await Promise.all(
        kinds.map(async (k) => {
          if (z < PLACE_STYLE[k].minZoom) {
            info[k] = { status: 'zoom' };
            return;
          }
          try {
            const list = k === 'supermarkets' ? await supermarketsInBounds(bounds, mine.signal) : await placesInBounds(k, bounds);
            const near = list.map((p) => ({ p, d: (p.lat - c.lat) ** 2 + (p.lng - c.lng) ** 2 })).sort((a, d) => a.d - d.d).slice(0, PLACE_MAX);
            near.forEach((x) => shown.push(x.p));
            info[k] = { status: 'ok', count: list.length, capped: list.length > PLACE_MAX };
          } catch (e: any) {
            if (e?.name === 'AbortError') return;
            info[k] = { status: 'error' };
          }
        }),
      );
      if (mine.signal.aborted) return;
      group.clearLayers();
      shown.forEach((p) => {
        const st = PLACE_STYLE[p.kind as PlaceKey];
        const links = (p.link || []).map((l) => `<a href="${escHtml(l.href)}" target="_blank" rel="noopener noreferrer" style="color:#124E50;font-weight:600;margin-right:10px">${escHtml(l.label)}</a>`).join('');
        const html = `<div style="font-family:system-ui,sans-serif;min-width:170px;max-width:230px"><div style="font-weight:700;font-size:13px;color:#0f172a">${escHtml(p.name)}</div>${p.detail ? `<div style="font-size:12px;color:#64748b;margin-top:2px">${escHtml(p.detail)}</div>` : ''}${links ? `<div style="font-size:12px;margin-top:6px">${links}</div>` : ''}</div>`;
        L.marker([p.lat, p.lng], {
          icon: L.divIcon({
            className: 'hv-pin-wrap',
            html: `<span class="hv-place-pin" style="background:${st.colour}" aria-hidden="true"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${st.glyph}</svg></span>`,
            iconSize: [0, 0],
          }),
          zIndexOffset: -300,
          title: p.name,
        })
          .bindPopup(html, { closeButton: false, offset: [0, -8] })
          .addTo(group);
      });
      setLayerInfo((cur) => ({ ...cur, ...info }));
    };
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(load, 350);
    };
    map.on('moveend', soon);
    load();
    return () => {
      map.off('moveend', soon);
      if (timer) clearTimeout(timer);
      ctl?.abort();
    };
  }, [details.stations, details.schools, details.gps, details.hospitals, details.dentists, details.pharmacies, details.mosques, details.churches, details.hindu, details.sikh, details.jewish, details.buddhist, details.otherfaiths, details.supermarkets]);

  // Planning and risk: flood zones, listed buildings, conservation areas (planning.data.gov.uk)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const ids = (['flood', 'conservation', 'listed'] as const).filter((id) => details[id]);
    (['flood', 'conservation', 'listed'] as const).forEach((id) => {
      if (!details[id] && planLayerRefs.current[id]) {
        planLayerRefs.current[id]!.remove();
        delete planLayerRefs.current[id];
        setLayerInfo((cur) => {
          const n = { ...cur };
          delete n[id];
          return n;
        });
      }
    });
    if (!ids.length) return;
    const ctls: Partial<Record<string, AbortController>> = {};
    let timer: ReturnType<typeof setTimeout> | null = null;
    const loadOne = async (id: 'flood' | 'listed' | 'conservation') => {
      const cfg = PLANNING[id];
      let group = planLayerRefs.current[id];
      if (!group) group = planLayerRefs.current[id] = L.layerGroup().addTo(map);
      if (map.getZoom() < cfg.minZoom) {
        group.clearLayers();
        setLayerInfo((cur) => ({ ...cur, [id]: { status: 'zoom' } }));
        return;
      }
      ctls[id]?.abort();
      const ctl = (ctls[id] = new AbortController());
      setLayerInfo((cur) => ({ ...cur, [id]: { ...(cur[id] || {}), status: 'loading' } as LayerInfo }));
      const b = map.getBounds();
      const w = b.getWest(), e = b.getEast(), so = b.getSouth(), n = b.getNorth();
      const geom = `POLYGON((${w} ${so},${e} ${so},${e} ${n},${w} ${n},${w} ${so}))`;
      try {
        const r = await fetch(`https://www.planning.data.gov.uk/entity.geojson?dataset=${cfg.dataset}&geometry=${encodeURIComponent(geom)}&geometry_relation=intersects&limit=${cfg.limit}`, { signal: ctl.signal });
        if (!r.ok) throw new Error(String(r.status));
        const j: any = await r.json();
        const feats: any[] = j.features || [];
        group.clearLayers();
        if (id === 'flood') {
          feats.sort((a, c) => Number(a.properties['flood-risk-level']) - Number(c.properties['flood-risk-level']));
          L.geoJSON(feats as any, {
            style: (f: any) => (Number(f?.properties?.['flood-risk-level']) >= 3 ? { color: '#1d4ed8', weight: 0.6, fillColor: '#2563eb', fillOpacity: 0.5 } : { color: '#60a5fa', weight: 0.6, fillColor: '#93c5fd', fillOpacity: 0.4 }),
            onEachFeature: (f: any, layer: L.Layer) => layer.bindTooltip(`Flood zone ${f.properties['flood-risk-level']}${Number(f.properties['flood-risk-level']) >= 3 ? ' (higher chance)' : ''}`, { sticky: true }),
          }).addTo(group);
        } else if (id === 'conservation') {
          L.geoJSON(feats as any, {
            style: { color: '#a16207', weight: 1.5, fillColor: '#ca8a04', fillOpacity: 0.25 },
            onEachFeature: (f: any, layer: L.Layer) => layer.bindTooltip(`Conservation area${f.properties.name ? `: ${escHtml(f.properties.name)}` : ''}`, { sticky: true }),
          }).addTo(group);
        } else {
          feats.forEach((f) => {
            const [lng, lat] = f.geometry?.coordinates || [];
            if (lat == null) return;
            const grade = String(f.properties['listed-building-grade'] || '');
            const colour = grade === 'I' ? '#991b1b' : grade === 'II*' ? '#d97706' : '#78716c';
            const doc = String(f.properties['documentation-url'] || '');
            const link = doc.startsWith('https://historicengland.org.uk/') ? `<a href="${escHtml(doc)}" target="_blank" rel="noopener noreferrer" style="color:#124E50;font-weight:600;font-size:12px">Historic England entry</a>` : '';
            L.circleMarker([lat, lng], { radius: 5, color: '#fff', weight: 1, fillColor: colour, fillOpacity: 0.9 })
              .bindPopup(`<div style="font-family:system-ui,sans-serif"><div style="font-weight:700;font-size:13px">${escHtml(f.properties.name || 'Listed building')}</div><div style="font-size:12px;color:#64748b;margin:2px 0 4px">Grade ${escHtml(grade || 'unknown')} listed</div>${link}</div>`, { closeButton: false })
              .addTo(group!);
          });
        }
        setLayerInfo((cur) => ({ ...cur, [id]: { status: 'ok', count: feats.length, capped: feats.length >= cfg.limit } }));
      } catch (err: any) {
        if (err?.name !== 'AbortError') setLayerInfo((cur) => ({ ...cur, [id]: { status: 'error' } }));
      }
    };
    const loadAll = () => ids.forEach((id) => loadOne(id));
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(loadAll, 500);
    };
    map.on('moveend', soon);
    loadAll();
    return () => {
      map.off('moveend', soon);
      if (timer) clearTimeout(timer);
      Object.values(ctls).forEach((c) => c?.abort());
    };
  }, [details.flood, details.listed, details.conservation]);

  // Jobs by town (Reed). Reed has no coordinates, so each town's jobs are drawn as one count pin at the town centre.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !details.jobs) {
      jobsLayerRef.current?.clearLayers();
      setLayerInfo((cur) => {
        const n = { ...cur };
        delete n.jobs;
        return n;
      });
      return;
    }
    if (!jobsLayerRef.current) jobsLayerRef.current = L.layerGroup().addTo(map);
    const group = jobsLayerRef.current;
    let ctl: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const load = async () => {
      ctl?.abort();
      const mine = (ctl = new AbortController());
      const z = map.getZoom();
      if (z < 9) {
        group.clearLayers();
        setLayerInfo((cur) => ({ ...cur, jobs: { status: 'zoom' } }));
        return;
      }
      setLayerInfo((cur) => ({ ...cur, jobs: { ...(cur.jobs || {}), status: 'loading' } as LayerInfo }));
      const c = map.getCenter();
      const dist = z >= 12 ? 5 : z >= 10 ? 10 : 20;
      try {
        const r = await fetch(`/api/jobs/area?lat=${c.lat.toFixed(2)}&lng=${c.lng.toFixed(2)}&dist=${dist}`, { signal: mine.signal });
        const j: { place: string; jobs: any[]; total: number } = await r.json();
        const byTown = new Map<string, any[]>();
        (j.jobs || []).forEach((x) => {
          const t = String(x.location || '').split(',')[0].trim();
          if (t) byTown.set(t, [...(byTown.get(t) || []), x]);
        });
        const towns = Array.from(byTown.entries()).sort((a, b) => b[1].length - a[1].length).slice(0, 14);
        const placed = await Promise.all(
          towns.map(async ([name, list]) => {
            if (!jobTownCache.has(name)) jobTownCache.set(name, geocodeUK(name));
            return { name, list, at: await jobTownCache.get(name)! };
          }),
        );
        if (mine.signal.aborted) return;
        group.clearLayers();
        placed.forEach(({ name, list, at }) => {
          if (!at) return;
          const rows = list.slice(0, 8).map((x) => `<li style="margin:4px 0"><a href="${escHtml(x.url)}" target="_blank" rel="noopener noreferrer nofollow" style="color:#124E50;font-weight:600;font-size:12px">${escHtml(x.title)}</a><div style="font-size:11px;color:#64748b">${escHtml(x.employer)}</div></li>`).join('');
          const n = list.length;
          L.marker([at.lat, at.lng], {
            icon: L.divIcon({
              className: 'hv-pin-wrap',
              html: `<span class="hv-jobs-pin" aria-hidden="true">${n}${n >= 100 ? '+' : ''}</span>`,
              iconSize: [0, 0],
            }),
            zIndexOffset: -250,
            title: `${name}: ${n} jobs`,
          })
            .bindPopup(`<div style="font-family:system-ui,sans-serif;min-width:200px;max-width:250px"><div style="font-weight:700;font-size:13px;color:#0f172a">${escHtml(name)}: ${n} of the latest jobs</div><ul style="list-style:none;margin:6px 0 0;padding:0">${rows}</ul><div style="font-size:11px;color:#64748b;margin-top:6px">From Reed. Applications are on reed.co.uk.</div></div>`, { closeButton: false })
            .addTo(group);
        });
        setLayerInfo((cur) => ({ ...cur, jobs: { status: 'ok', count: j.total || 0 } }));
      } catch (e: any) {
        if (e?.name !== 'AbortError') setLayerInfo((cur) => ({ ...cur, jobs: { status: 'error' } }));
      }
    };
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(load, 700);
    };
    map.on('moveend', soon);
    load();
    return () => {
      map.off('moveend', soon);
      if (timer) clearTimeout(timer);
      ctl?.abort();
    };
  }, [details.jobs]);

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
      const TINTS = [['#ccfbf1', '#115e59'], ['#fef3c7', '#92400e'], ['#e0f2fe', '#075985'], ['#ffe4e6', '#9f1239'], ['#ede9fe', '#5b21b6'], ['#d1fae5', '#065f46']];
      let h = 0;
      for (const ch of a.name) h = (h * 31 + ch.charCodeAt(0)) | 0;
      const [bg, fg] = TINTS[Math.abs(h) % TINTS.length];
      const ini = a.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
      const html =
        `<div style="font-family:system-ui,sans-serif;width:260px;padding:14px">` +
        `<div style="display:flex;gap:10px;align-items:flex-start">` +
        `<div style="width:44px;height:44px;border-radius:10px;background:${bg};color:${fg};font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center;flex-shrink:0">${esc(ini)}</div>` +
        `<div style="min-width:0"><div style="font-weight:700;font-size:14px;line-height:1.25;color:#0f172a">${esc(a.name)}</div>` +
        (addr ? `<div style="font-size:12px;color:#64748b;margin-top:3px;line-height:1.35">${esc(addr)}</div>` : '') + `</div></div>` +
        `<div style="margin-top:10px;font-size:12px;display:flex;flex-wrap:wrap;gap:4px 12px;color:#475569">` +
        (a.claimed ? `<span style="color:#047857;font-weight:600">On Homeverb</span>` : '') +
        (a.listing_count > 0 ? `<span style="color:#115e59;font-weight:600">${a.listing_count} ${a.listing_count === 1 ? 'property' : 'properties'}</span>` : '') +
        (a.phone ? `<a href="tel:${esc(a.phone)}" style="color:#475569;text-decoration:none">${esc(a.phone)}</a>` : '') + `</div>` +
        `<div style="display:flex;gap:8px;margin-top:12px">` +
        `<button type="button" data-quick style="flex:1;padding:8px 0;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-size:12px;font-weight:600;color:#0f172a;cursor:pointer">Quick view</button>` +
        `<a href="/estate-agents/${encodeURIComponent(a.slug)}" style="flex:1;padding:8px 0;border-radius:8px;background:#124E50;font-size:12px;font-weight:600;color:#fff;text-align:center;text-decoration:none">Full profile</a></div></div>`;
      L.marker([a.lat, a.lng], {
        icon: L.divIcon({
          className: 'hv-pin-wrap',
          html: '<span class="hv-agent-pin" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/></svg></span>',
          iconSize: [0, 0],
        }),
        zIndexOffset: -500,
        title: a.name,
      })
        .bindPopup(html, { closeButton: false, offset: [0, -8], className: 'hv-agent-popup', minWidth: 260 })
        .on('popupopen', (e: L.PopupEvent) => {
          e.popup.getElement()?.querySelector('[data-quick]')?.addEventListener('click', () => { setQuickAgent(a); e.popup.close(); });
        })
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
      const poly = L.polygon(areaPolygon, areaKind === 'journey' ? { color: '#124E50', weight: 2.5, dashArray: '7 5', fillColor: '#124E50', fillOpacity: 0.2 } : { color: '#7c3aed', weight: 2, fillOpacity: 0.1 }).addTo(map);
      areaLayerRef.current = poly;
      map.fitBounds(poly.getBounds(), { padding: [40, 40] });
    }
  }, [areaPolygon, areaKind]);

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
          <div className="mt-2 flex max-h-[calc(100dvh-9rem)] w-[290px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl bg-white text-sm shadow-xl ring-1 ring-black/5"><div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex items-center justify-between px-4 pb-1 pt-3">
              <span className="text-base font-bold text-slate-900">Layers</span>
              <button type="button" aria-label="Close layers" onClick={() => setLayersOpen(false)} className="rounded-full p-1 text-slate-500 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-4 pb-3 pt-2">
              <div className="mb-2 text-xs font-semibold text-slate-500">Map style</div>
              <div className="grid grid-cols-3 gap-2">
                {(['street', 'light', 'satellite'] as BaseLayer[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setBase(l)}
                    aria-pressed={base === l}
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold capitalize ${base === l ? 'border-[#124E50] bg-[#124E50] text-white' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            {DETAIL_GROUPS.map((g) => (
              <div key={g.title} className="border-t border-slate-100 px-4 pb-3 pt-3">
                <div className="mb-2 text-xs font-semibold text-slate-500">{g.title}</div>
                <div className="space-y-1.5">
                  {g.items.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      role="switch"
                      aria-checked={details[d.id]}
                      onClick={() => setDetails((cur) => ({ ...cur, [d.id]: !cur[d.id] }))}
                      className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left ${details[d.id] ? 'border-slate-800 bg-slate-50' : 'border-slate-200 hover:bg-slate-50'}`}
                    >
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: d.colour }} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-900">{d.label}</span>
                        <span className="block truncate text-[11px] text-slate-500">{d.blurb}</span>
                      </span>
                      <span className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${details[d.id] ? 'bg-slate-800' : 'bg-slate-300'}`}>
                        <span className={`h-4 w-4 rounded-full bg-white transition ${details[d.id] ? 'translate-x-4' : ''}`} />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
              <button type="button" onClick={() => setDetails(ALL_OFF)} className="text-sm font-semibold text-slate-700 underline decoration-red-500 underline-offset-4">
                Clear all
              </button>
              <button type="button" onClick={() => setLayersOpen(false)} className="rounded-full bg-[#124E50] px-6 py-2 text-sm font-bold text-white">
                Done
              </button>
            </div>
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
      {Object.values(details).some(Boolean) && (
        <div className="absolute bottom-10 left-3 z-[500] max-h-[45%] max-w-[250px] space-y-1.5 overflow-y-auto rounded-xl bg-white/95 p-3 text-[11px] leading-snug text-slate-700 shadow ring-1 ring-black/5">
          {details.crime && (
            <div>
              <div className="font-semibold text-slate-900">Crime{crimeInfo.month ? `, ${prettyMonth(crimeInfo.month)}` : ''}</div>
              {crimeInfo.status === 'zoom' && <div>Zoom in to see crimes on each street.</div>}
              {crimeInfo.status === 'loading' && <div>Loading crimes…</div>}
              {crimeInfo.status === 'toolarge' && <div>Too many crimes in view. Zoom in a little.</div>}
              {crimeInfo.status === 'error' && <div>Crime data is unavailable right now.</div>}
              {crimeInfo.status === 'ok' && (
                <div>
                  {crimeInfo.count?.toLocaleString()} reported in view. Bigger, redder circles mean more. Police data, locations are approximate.
                </div>
              )}
            </div>
          )}
          {details.noise && (
            <div>
              <div className="font-semibold text-slate-900">Road noise</div>
              <div>Green is quieter, red is louder. Modelled yearly average from major roads in England, not a measurement.</div>
            </div>
          )}
          {details.air && (
            <div>
              <div className="font-semibold text-slate-900">Air quality, 2024</div>
              <div>Nitrogen dioxide, 1 km squares. Purple is lower, yellow is higher. Modelled background level, not street level.</div>
            </div>
          )}
          {(Object.keys(PLACE_STYLE) as PlaceKey[]).filter((k) => details[k]).map((k) => {
            const st = PLACE_STYLE[k];
            const li = layerInfo[k];
            return (
              <div key={k}>
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: st.colour }} />
                  {st.label}
                </div>
                {(!li || li.status === 'loading') && <div>Loading…</div>}
                {li?.status === 'zoom' && <div>Zoom in to see {st.label.toLowerCase()}.</div>}
                {li?.status === 'error' && <div>{k === 'supermarkets' ? 'Shop data is busy right now. Try again shortly.' : 'This data could not be loaded.'}</div>}
                {li?.status === 'ok' && <div>{li.count?.toLocaleString()} in view{li.capped ? `, showing the ${PLACE_MAX} nearest the centre. Zoom in for the rest.` : '.'}{k === 'schools' ? ' Ratings are on each school\'s Ofsted page.' : ''}</div>}
              </div>
            );
          })}
          {details.jobs && (
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: '#7c3aed' }} />
                Jobs
              </div>
              {layerInfo.jobs?.status === 'zoom' ? <div>Zoom in a little to see jobs.</div> : layerInfo.jobs?.status === 'error' ? <div>Jobs could not be loaded just now.</div> : <div>Each number is how many of the latest jobs Reed lists in that town{layerInfo.jobs?.count ? `, out of ${layerInfo.jobs.count.toLocaleString('en-GB')} nearby` : ''}. Pins sit at the town centre, not at the workplace.</div>}
            </div>
          )}
          {details.flood && (
            <div>
              <div className="font-semibold text-slate-900">Flood zones (rivers and sea)</div>
              {layerInfo.flood?.status === 'zoom' ? <div>Zoom in to see flood zones.</div> : layerInfo.flood?.status === 'error' ? <div>Flood data could not be loaded.</div> : <div>Dark blue is zone 3 (higher chance), light blue is zone 2. Environment Agency data. This does not cover surface water or groundwater, so check gov.uk before buying.{layerInfo.flood?.capped ? ' Zoom in for the rest.' : ''}</div>}
            </div>
          )}
          {details.listed && (
            <div>
              <div className="font-semibold text-slate-900">Listed buildings</div>
              {layerInfo.listed?.status === 'zoom' ? <div>Zoom in closer to see listed buildings.</div> : layerInfo.listed?.status === 'error' ? <div>Listing data could not be loaded.</div> : <div>Dark red is grade I, orange is II*, grey is II. Historic England data.{layerInfo.listed?.capped ? ' More in view, zoom in.' : ''}</div>}
            </div>
          )}
          {details.conservation && (
            <div>
              <div className="font-semibold text-slate-900">Conservation areas</div>
              {layerInfo.conservation?.status === 'zoom' ? <div>Zoom in to see conservation areas.</div> : layerInfo.conservation?.status === 'error' ? <div>Data could not be loaded.</div> : <div>Shown only where the council has published its boundary. Not seeing one does not mean a home is outside one, so ask the council.</div>}
            </div>
          )}
          {details.cycling && (
            <div>
              <div className="font-semibold text-slate-900">Cycling</div>
              <div>Cycle lanes, tracks and routes from OpenStreetMap.</div>
            </div>
          )}
        </div>
      )}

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
      <AgentQuickView agent={quickAgent} onClose={() => setQuickAgent(null)} />
    </div>
  );
}
