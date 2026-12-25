'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { formatPrice } from '@/lib/property-utils';
import { milesBetween, nearestPlaces, walkMinutes } from '@/lib/places';

export type CompareProp = {
  id: string; title: string | null; address_line_1: string | null; town: string | null; postcode: string | null;
  price: number | null; display_price: string | null; listing_type: string; bedrooms: number | null; bathrooms: number | null;
  property_type: string | null; tenure: string | null; epc_rating: string | null; council_tax_band: string | null;
  floor_area_sqm: number | null; latitude: number | null; longitude: number | null; student_let?: boolean | null;
  property_images: { url: string; position: number }[];
};
type Extra = { council?: number | null; bandD?: number | null; sf?: number | null; uf?: number | null; gig?: number | null; med?: number | null; station?: { name: string; mins: number } | null; uni?: { name: string; miles: number } | null };
type CouncilRec = { n: string; l: string[]; b: number[] };

const gbp = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`;
const compact = (pc: string | null) => (pc || '').replace(/\s+/g, '').toUpperCase();
const label = (s: string | null) => (s ? s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : null);

export function CompareTable({ props }: { props: CompareProp[] }) {
  const [extra, setExtra] = useState<Record<string, Extra>>({});
  const key = props.map((p) => p.id).join(',');

  useEffect(() => {
    let dead = false;
    (async () => {
      const sb = createSupabaseBrowserClient();
      const pcs = Array.from(new Set(props.map((p) => compact(p.postcode)).filter((c) => c.length >= 5)));
      const councilP: Promise<Record<string, CouncilRec> | null> = fetch('/council-tax/index.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const codesP: Promise<Record<string, string | undefined>> = pcs.length
        ? fetch('https://api.postcodes.io/postcodes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postcodes: pcs }) })
            .then((r) => r.json()).then((j) => Object.fromEntries((j.result || []).map((x: any) => [compact(x.query), x.result?.codes?.admin_district]))).catch(() => ({}))
        : Promise.resolve({});
      const [council, codes] = await Promise.all([councilP, codesP]);
      const districts = Array.from(new Set(pcs.map((c) => c.slice(0, -3))));
      const bb: Record<string, Record<string, number[]> | null> = {};
      await Promise.all(districts.map(async (d) => { bb[d] = await fetch(`/broadband/${d}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null); }));
      const out: Record<string, Extra> = {};
      await Promise.all(props.map(async (p) => {
        const c = compact(p.postcode);
        const e: Extra = {};
        const rec = council && codes[c] ? council[codes[c] as string] : null;
        if (rec) {
          const i = rec.l.indexOf((p.council_tax_band || '').trim().toUpperCase().slice(0, 1));
          e.council = i >= 0 ? rec.b[i] : null;
          const d = rec.l.indexOf('D');
          e.bandD = d >= 0 ? rec.b[d] : null;
        }
        const v = c.length >= 5 ? bb[c.slice(0, -3)]?.[c.slice(-3)] : null;
        if (v) { e.sf = v[0]; e.uf = v[1]; e.gig = v[2]; e.med = v[4] ?? null; }
        if (p.latitude != null && p.longitude != null) {
          const lat = Number(p.latitude), lng = Number(p.longitude);
          const st = await nearestPlaces('stations', lat, lng, 1, 8).catch(() => []);
          if (st[0]) e.station = { name: st[0].place.name, mins: walkMinutes(st[0].miles) };
          const dLat = 6 / 69, dLng = 6 / (69 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
          const { data } = await sb.from('universities').select('name, latitude, longitude').gte('latitude', lat - dLat).lte('latitude', lat + dLat).gte('longitude', lng - dLng).lte('longitude', lng + dLng).limit(30);
          const u = (data || []).map((x: any) => ({ name: x.name as string, miles: milesBetween(lat, lng, Number(x.latitude), Number(x.longitude)) })).sort((a, b) => a.miles - b.miles)[0];
          if (u && u.miles <= 6) e.uni = u;
        }
        out[p.id] = e;
      }));
      if (!dead) setExtra(out);
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const perSqm = (p: CompareProp) => (p.listing_type === 'sale' && p.price && p.floor_area_sqm ? Math.round(p.price / Number(p.floor_area_sqm)) : null);
  type Row = { name: string; get: (p: CompareProp) => string | null; num?: (p: CompareProp) => number | null; best?: 'low' | 'high' };
  const rows: Row[] = useMemo(() => [
    { name: 'Price', get: (p) => formatPrice(p), num: (p) => (p.listing_type === props[0]?.listing_type ? p.price : null), best: 'low' },
    { name: 'Type', get: (p) => label(p.property_type) },
    { name: 'Bedrooms', get: (p) => (p.bedrooms != null ? String(p.bedrooms) : null) },
    { name: 'Bathrooms', get: (p) => (p.bathrooms != null ? String(p.bathrooms) : null) },
    { name: 'Floor area', get: (p) => (p.floor_area_sqm ? `${Math.round(Number(p.floor_area_sqm))} sq m` : null) },
    { name: 'Price per sq m', get: (p) => (perSqm(p) ? gbp(perSqm(p)!) : null), num: perSqm, best: 'low' },
    { name: 'Tenure', get: (p) => label(p.tenure) },
    { name: 'EPC rating', get: (p) => (p.epc_rating ? p.epc_rating.toUpperCase() : null) },
    { name: 'Council tax a year', get: (p) => { const e = extra[p.id]; return e?.council != null ? gbp(e.council) : e?.bandD != null ? `Band not stated (Band D is ${gbp(e.bandD)})` : null; }, num: (p) => extra[p.id]?.council ?? null, best: 'low' },
    { name: 'Gigabit broadband in postcode', get: (p) => (extra[p.id]?.gig != null ? `${extra[p.id]!.gig}%` : null), num: (p) => extra[p.id]?.gig ?? null, best: 'high' },
    { name: 'Ultrafast in postcode', get: (p) => (extra[p.id]?.uf != null ? `${extra[p.id]!.uf}%` : null), num: (p) => extra[p.id]?.uf ?? null, best: 'high' },
    { name: 'Nearest station', get: (p) => { const s = extra[p.id]?.station; return s ? `${s.name}, ${s.mins} min walk (est.)` : null; }, num: (p) => extra[p.id]?.station?.mins ?? null, best: 'low' },
    { name: 'Nearest university', get: (p) => { const u = extra[p.id]?.uni; return u ? `${u.name}, ${u.miles.toFixed(1)} mi` : null; } },
  ], [extra, props]);

  const head = 'sticky left-0 z-10 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-600';
  return (
    <div className="mt-5">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr>
              <th className={head} />
              {props.map((p) => {
                const img = p.property_images?.slice().sort((a, b) => a.position - b.position)[0]?.url;
                return (
                  <th key={p.id} className="min-w-[180px] max-w-[240px] border-l border-slate-100 p-3 text-left align-top font-normal">
                    {img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="" className="mb-2 h-24 w-full rounded-md object-cover" /> : <div className="mb-2 h-24 rounded-md bg-slate-100" />}
                    <Link href={`/properties/${p.id}`} className="block font-semibold text-slate-900 hover:text-teal-700">{[p.address_line_1, p.town].filter(Boolean).join(', ') || p.title || 'Home'}</Link>
                    <span className="text-xs text-slate-500">{p.postcode}</span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const nums = props.map((p) => r.num?.(p) ?? null);
              const valid = nums.filter((n): n is number => n != null);
              const target = r.best && valid.length > 1 ? (r.best === 'low' ? Math.min(...valid) : Math.max(...valid)) : null;
              if (props.every((p) => !r.get(p))) return null;
              return (
                <tr key={r.name} className="border-t border-slate-100">
                  <th scope="row" className={`${head} font-medium`}>{r.name}</th>
                  {props.map((p, i) => {
                    const v = r.get(p);
                    const isBest = target != null && nums[i] === target;
                    return <td key={p.id} className={`border-l border-slate-100 px-3 py-2 ${isBest ? 'font-bold text-teal-800' : 'text-slate-800'}`}>{v || <span className="text-slate-400">Not stated</span>}</td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-500">Bold marks the lowest price, council tax, price per sq m and station walk, and the highest broadband, among homes with a figure. Prices only compare homes of the same kind as the first one. Council tax uses the band the agent states. Broadband is Ofcom&apos;s 2022 postcode snapshot. Station walks and university distances are estimates from straight-line distance.</p>
    </div>
  );
}
