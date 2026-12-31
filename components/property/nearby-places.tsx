'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { nearestPlaces, supermarketsInBounds, milesBetween, walkMinutes, MOSQUE_TRADITIONS, CHURCH_DENOMS, FAITH_KINDS, type PlaceKind, type Place } from '@/lib/places';

type Row = { place: Place; miles: number };
type Data = {
  stations: Row[];
  primary: Row[];
  secondary: Row[];
  gps: Row[];
  hospitals: Row[];
  dentists: Row[];
  pharmacies: Row[];
  worship: Record<string, Row[]>;
  shops: Row[] | null; // null = unavailable
};

const PRIMARY = new Set(['Primary', 'Middle deemed primary', 'Nursery']);
const SECONDARY = new Set(['Secondary', 'Middle deemed secondary', 'All-through', '16 plus']);

function dist(miles: number) {
  const walk = miles <= 1.5 ? ` · about ${walkMinutes(miles)} min walk` : '';
  return `${miles < 0.1 ? '<0.1' : miles.toFixed(1)} mi${walk}`;
}

function Group({ title, rows, note }: { title: string; rows: Row[] | null; note?: string }) {
  if (rows === null) return null;
  if (!rows.length) return null;
  return (
    <div>
      {title && <h3 className="text-sm font-semibold text-slate-900">{title}</h3>}
      <ul className="mt-1.5 space-y-1.5">
        {rows.map(({ place, miles }) => (
          <li key={`${place.name}-${place.lat}-${place.lng}`} className="flex items-start justify-between gap-3 text-sm">
            <span className="min-w-0">
              {place.href ? (
                <Link href={place.href} className="block truncate font-medium text-teal-800 hover:underline">{place.name}</Link>
              ) : (
                <span className="block truncate text-slate-800">{place.name}</span>
              )}
              {place.detail && <span className="block truncate text-xs text-slate-500">{place.detail}</span>}
            </span>
            <span className="shrink-0 text-xs text-slate-600">{dist(miles)}</span>
          </li>
        ))}
      </ul>
      {note && <p className="mt-1 text-[11px] text-slate-500">{note}</p>}
    </div>
  );
}

/** Closest stations, schools, GPs, dentists, hospitals and supermarkets to a listing. Loaded in the browser from static open data. */
export function NearbyPlaces({ lat, lng, postcode }: { lat: number | null | undefined; lng: number | null | undefined; postcode?: string | null }) {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [faith, setFaith] = useState('');
  const [trad, setTrad] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let la = lat ?? null;
      let ln = lng ?? null;
      if ((la == null || ln == null) && postcode) {
        try {
          const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(postcode.replace(/\s+/g, ''))}`);
          const j: any = await r.json();
          if (j?.result?.latitude != null) {
            la = j.result.latitude;
            ln = j.result.longitude;
          }
        } catch {
          /* fall through */
        }
      }
      if (la == null || ln == null) {
        if (!cancelled) setFailed(true);
        return;
      }
      const [stations, primary, secondary, gps, hospitals, dentists, pharmacies, worship] = await Promise.all([
        nearestPlaces('stations', la, ln, 3, 10),
        nearestPlaces('schools', la, ln, 3, 8, (p) => PRIMARY.has(p.sub || '')),
        nearestPlaces('schools', la, ln, 3, 12, (p) => SECONDARY.has(p.sub || '')),
        nearestPlaces('gps', la, ln, 2, 8),
        nearestPlaces('hospitals', la, ln, 1, 25),
        nearestPlaces('dentists', la, ln, 2, 8),
        nearestPlaces('pharmacies', la, ln, 2, 8),
        Promise.all(FAITH_KINDS.map(async (f) => [f.kind, await nearestPlaces(f.kind, la!, ln!, f.kind === 'churches' ? 80 : 40, f.kind === 'churches' ? 3 : 6)] as const)).then((e) => Object.fromEntries(e) as Record<string, Row[]>),
      ]);
      if (cancelled) return;
      setData({ stations, primary, secondary, gps, hospitals, dentists, pharmacies, worship, shops: null });
      // supermarkets come from OpenStreetMap live, so they are best effort and arrive a little later
      const d = 0.02;
      supermarketsInBounds({ south: la - d, north: la + d, west: ln - d * 1.6, east: ln + d * 1.6 })
        .then((list) => {
          if (cancelled) return;
          const rows = list.map((p) => ({ place: p, miles: milesBetween(la!, ln!, p.lat, p.lng) })).sort((a, b) => a.miles - b.miles).slice(0, 3);
          setData((cur) => (cur ? { ...cur, shops: rows } : cur));
        })
        .catch(() => undefined);
    })().catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [lat, lng, postcode]);

  if (failed || !data) return null;
  const faithOptions = FAITH_KINDS.filter((f) => (data.worship[f.kind] || []).length > 0);
  const faithKind = faithOptions.find((f) => f.kind === faith)?.kind;
  const tradOptions = faithKind === 'mosques' ? MOSQUE_TRADITIONS : faithKind === 'churches' ? CHURCH_DENOMS : null;
  const worshipRows = faithKind
    ? (data.worship[faithKind] || []).filter((r) => !trad || (r.place.sub || '').split(' ').includes(trad)).slice(0, 3)
    : faithOptions.map((f) => data.worship[f.kind][0]).sort((a, b) => a.miles - b.miles).slice(0, 7); // nearest of each faith
  const any = data.stations.length || data.primary.length || data.secondary.length || data.gps.length || data.hospitals.length || data.dentists.length || data.pharmacies.length || Object.values(data.worship).some((r) => r.length) || data.shops?.length;
  if (!any) return null;

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5" aria-label="Nearby">
      <h2 className="text-lg font-bold text-slate-900">Nearby</h2>
      <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
        <Group title="Stations" rows={data.stations} />
        <Group title="Primary schools" rows={data.primary} note="Each school's page links to its inspection reports." />
        <Group title="Secondary schools" rows={data.secondary} />
        <Group title="GP surgeries" rows={data.gps} />
        <Group title="Hospital" rows={data.hospitals} />
        <Group title="Dental practices" rows={data.dentists} note="Listed in the NHS directory. It does not say whether a practice is taking new patients or NHS patients. Ask the practice." />
        <Group title="Pharmacies" rows={data.pharmacies} note="NHS community pharmacies. Opening hours change, so check with the pharmacy." />
        {faithOptions.length > 0 && (
          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Places of worship</h3>
              <span className="flex gap-2">
                <select aria-label="Faith" value={faithKind} onChange={(e) => { setFaith(e.target.value); setTrad(''); }} className="border border-slate-300 bg-white px-1.5 py-0.5 text-xs text-slate-700" style={{ borderRadius: 3 }}>
                  <option value="">Nearest of each</option>
                  {faithOptions.map((f) => <option key={f.kind} value={f.kind}>{f.label}</option>)}
                </select>
                {tradOptions && (
                  <select aria-label="Tradition or denomination" value={trad} onChange={(e) => setTrad(e.target.value)} className="border border-slate-300 bg-white px-1.5 py-0.5 text-xs text-slate-700" style={{ borderRadius: 3 }}>
                    <option value="">{faithKind === 'mosques' ? 'All traditions' : 'All denominations'}</option>
                    {Object.entries(tradOptions).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
                  </select>
                )}
              </span>
            </div>
            {worshipRows.length ? <Group title="" rows={worshipRows} note={faithKind === 'mosques' ? 'Mosques are from the MuslimsInBritain.org directory. Traditions are as listed there, not checked by Homeverb. Check with the mosque for prayer times and what it offers.' : 'From OpenStreetMap contributors, so it may be incomplete or out of date. Denominations are as tagged there, not checked by Homeverb. Check with the place of worship for services and what it offers.'} /> : <p className="mt-1.5 text-xs text-slate-500">None listed nearby{trad ? ' for this choice' : ''}.</p>}
          </div>
        )}
        <Group title="Supermarkets" rows={data.shops} />
      </div>
      <p className="mt-4 text-[11px] leading-snug text-slate-500">
        Straight-line distances from the property&apos;s map position, which for some listings is the middle of the postcode. Walking times are estimates. Being near a school does not mean a place there. Check admissions with the school or council.
      </p>
    </section>
  );
}
