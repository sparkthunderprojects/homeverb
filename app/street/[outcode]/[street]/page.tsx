export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SellCta } from '@/components/sold/sell-cta';
import { StreetAlert } from '@/components/sold/street-alert';
import { SaleList, SOLD_ATTRIBUTION } from '@/components/sold/sale-list';
import { YearBars } from '@/components/sold/year-bars';
import { createPublicClient } from '@/lib/supabase/public';
import { getOutcode, summarise } from '@/lib/sold-store';
import { loadStreetSales, slugify, streetHref } from '@/lib/sold-address';
import { PROPERTY_TYPES, gbp, titleCase } from '@/lib/sold-utils';
import { lookupManyWithFallback } from '@/lib/postcodes';
import { milesBetween, nearestPlaces, placesInBounds, walkMinutes } from '@/lib/places';
import { pct, pctClass } from '@/lib/hpi-utils';
import { SITE_URL } from '@/lib/site';
import { Suspense } from 'react';
import { NearbyUniversities } from '@/components/student/nearby-universities';
import { haversineMiles } from '@/lib/property-utils';
import { GYM_CREDIT, gymAddress, safeUrl } from '@/lib/gym-utils';
import { FAITH_KINDS } from '@/lib/places';
import { CONVEYANCER_NOTE } from '@/lib/conveyancers';
import { applyFilters } from '@/lib/sold-store';

const day = { next: { revalidate: 86400 } } as RequestInit;
async function json<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { ...day, signal: AbortSignal.timeout(4000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}

async function findStreet(outcode: string, slug: string) {
  const o = outcode.toUpperCase();
  const meta = await getOutcode(o);
  if (!meta) return null;
  const name = Object.keys(meta.streets).find((s) => slugify(s) === slug);
  return name ? { o, name, meta } : null;
}

export async function generateMetadata({ params }: { params: { outcode: string; street: string } }): Promise<Metadata> {
  const f = await findStreet(params.outcode, params.street);
  if (!f) return { title: 'Street not found | Homeverb' };
  const n = titleCase(f.name);
  return {
    title: `${n}, ${f.o}: sold prices, homes for sale and the area | Homeverb`,
    description: `${n} in ${f.o}: what homes have sold for, homes for sale and to rent now, nearby stations and schools, and council tax. From public records and live listings.`,
    alternates: { canonical: `${SITE_URL}/street/${f.o}/${params.street}` },
  };
}

function Card({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return <section id={id} className="scroll-mt-20 border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}><h2 className="mb-3 text-lg font-bold text-slate-900">{title}</h2>{children}</section>;
}
const median = (v: number[]) => { if (!v.length) return null; const s = [...v].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

export default async function StreetHub({ params, searchParams }: { params: { outcode: string; street: string }; searchParams: { type?: string; years?: string } }) {
  const f = await findStreet(params.outcode, params.street);
  if (!f) notFound();
  const { o, name, meta } = f;
  const sales = (await loadStreetSales(o, name)).sort((a, b) => (a.date < b.date ? 1 : -1));
  if (sales.length === 0) notFound();
  const nice = titleCase(name);
  const fType = ['D', 'S', 'T', 'F'].includes(String(searchParams?.type)) ? String(searchParams.type) : '';
  const fYears = ['2', '5', '10'].includes(String(searchParams?.years)) ? Number(searchParams.years) : 0;
  const base = `/street/${o}/${params.street}`;
  const chipHref = (t: string, y: number) => `${base}${t || y ? '?' : ''}${[t ? `type=${t}` : '', y ? `years=${y}` : ''].filter(Boolean).join('&')}#sold`;

  // Where the street is: the middle of the postcodes it runs through.
  const pcs = Array.from(new Set(sales.map((s) => s.pc))).slice(0, 40);
  const pos = await lookupManyWithFallback(pcs);
  const pts = pcs.map((p) => pos.get(p.replace(/\s+/g, ''))).filter(Boolean) as { lat: number; lng: number; laCode: string | null; laName: string | null }[];
  const lat = pts.length ? pts.reduce((a, p) => a + p.lat, 0) / pts.length : null;
  const lng = pts.length ? pts.reduce((a, p) => a + p.lng, 0) / pts.length : null;
  const laCode = pts.find((p) => p.laCode)?.laCode || null;
  const laName = pts.find((p) => p.laName)?.laName || null;

  const sb = createPublicClient();
  const cos = lat != null ? Math.max(0.2, Math.cos((lat * Math.PI) / 180)) : 1;
  const d = 0.6 / 69, dl = d / cos;
  const [homesRes, hpiRes, stations, schoolsAll, gps, dentists, pharmacies, hospitals, agentsRes, convRes, gymsRes, council, bbJson, worship] = await Promise.all([
    lat != null && lng != null
      ? sb.from('properties').select('id, listing_type, price, title, address_line_1, bedrooms, property_type, agents:agency_id!inner(status)')
          .eq('market', 'residential').in('status', ['available', 'under_offer']).eq('agents.status', 'approved')
          .gte('latitude', lat - d).lte('latitude', lat + d).gte('longitude', lng - dl).lte('longitude', lng + dl)
          .ilike('address_line_1', `%${nice.replace(/[%_,]/g, ' ')}%`).limit(20)
      : Promise.resolve({ data: [] as any[] }),
    laCode ? sb.from('hpi_latest').select('name, slug, average_price, change_12m').eq('code', laCode).maybeSingle() : Promise.resolve({ data: null as any }),
    lat != null && lng != null ? nearestPlaces('stations', lat, lng, 3, 5) : Promise.resolve([] as any[]),
    lat != null && lng != null ? placesInBounds('schools', { south: lat - 1 / 69, north: lat + 1 / 69, west: lng - 1 / 69 / cos, east: lng + 1 / 69 / cos }) : Promise.resolve([] as any[]),
    lat != null && lng != null ? placesInBounds('gps', { south: lat - 1 / 69, north: lat + 1 / 69, west: lng - 1 / 69 / cos, east: lng + 1 / 69 / cos }) : Promise.resolve([] as any[]),
    lat != null && lng != null ? placesInBounds('dentists', { south: lat - 1 / 69, north: lat + 1 / 69, west: lng - 1 / 69 / cos, east: lng + 1 / 69 / cos }) : Promise.resolve([] as any[]),
    lat != null && lng != null ? placesInBounds('pharmacies', { south: lat - 1 / 69, north: lat + 1 / 69, west: lng - 1 / 69 / cos, east: lng + 1 / 69 / cos }) : Promise.resolve([] as any[]),
    lat != null && lng != null ? nearestPlaces('hospitals', lat, lng, 1, 25) : Promise.resolve([] as any[]),
    lat != null && lng != null
      ? sb.from('agency_directory_public').select('id, slug, name, street, city, postcode, latitude, longitude, category').eq('category', 'Real estate agent')
          .gte('latitude', lat - 2 / 69).lte('latitude', lat + 2 / 69).gte('longitude', lng - 2 / 69 / cos).lte('longitude', lng + 2 / 69 / cos).limit(120)
      : Promise.resolve({ data: [] as any[] }),
    sb.from('conveyancers_public').select('id, name, slug, town, postcode').ilike('postcode', `${o} %`).order('name').limit(6),
    lat != null && lng != null
      ? sb.from('gym_directory_public').select('id, slug, name, street, city, postcode, website, latitude, longitude')
          .gte('latitude', lat - 2 / 69).lte('latitude', lat + 2 / 69).gte('longitude', lng - 2 / 69 / cos).lte('longitude', lng + 2 / 69 / cos).limit(60)
      : Promise.resolve({ data: [] as any[] }),
    laCode ? json<Record<string, { n: string; p: string; l: string[]; b: number[] }>>(`${SITE_URL}/council-tax/index.json`) : Promise.resolve(null),
    json<Record<string, number[]>>(`${SITE_URL}/broadband/${o}.json`),
    lat != null && lng != null ? Promise.all(FAITH_KINDS.map(async (fk) => ({ label: fk.label, hit: (await nearestPlaces(fk.kind, lat, lng, 1, 1))[0] || null }))) : Promise.resolve([] as { label: string; hit: any }[]),
  ]);

  const homes = (homesRes.data || []) as any[];
  const forSale = homes.filter((h) => h.listing_type === 'sale');
  const toRent = homes.filter((h) => h.listing_type === 'rent');
  const hp = hpiRes.data as { name: string; slug: string; average_price: number; change_12m: number | null } | null;
  const miles = (p: any) => milesBetween(lat as number, lng as number, p.lat, p.lng);
  const schools = lat != null ? (schoolsAll as any[]).map((p) => ({ p, m: miles(p) })).filter((x) => x.m <= 1).sort((a, b) => a.m - b.m) : [];
  const near = (list: any[], n: number) => (lat != null ? list.map((p) => ({ p, m: miles(p) })).filter((x) => x.m <= 1).sort((a, b) => a.m - b.m).slice(0, n) : []);
  const PRIMARY = new Set(['Primary', 'Middle deemed primary', 'Nursery']);
  const SECONDARY = new Set(['Secondary', 'Middle deemed secondary', 'All-through', '16 plus']);
  const primary = schools.filter((x) => PRIMARY.has(x.p.sub || '')).slice(0, 3);
  const secondary = schools.filter((x) => SECONDARY.has(x.p.sub || '')).slice(0, 3);
  const gpNear = near(gps as any[], 3), dentNear = near(dentists as any[], 3), pharmNear = near(pharmacies as any[], 3);
  const hospital = (hospitals as any[])[0];
  const List = ({ rows }: { rows: { p: any; m: number }[] }) => <ul className="mt-1 space-y-1 text-slate-600">{rows.map(({ p, m }) => <li key={p.name + m}>{p.href ? <Link href={p.href} className="text-teal-700 hover:underline">{p.name}</Link> : p.name} · {m.toFixed(1)} mi</li>)}</ul>;

  const agents = ((agentsRes.data || []) as any[]).map((a) => ({ ...a, miles: haversineMiles(lat as number, lng as number, Number(a.latitude), Number(a.longitude)) })).filter((a) => a.miles <= 2).sort((a, b) => a.miles - b.miles).slice(0, 6);
  const convs = (convRes.data || []) as any[];
  const gyms = ((gymsRes.data || []) as any[]).map((g) => ({ ...g, miles: haversineMiles(lat as number, lng as number, Number(g.latitude), Number(g.longitude)) })).filter((g) => g.miles <= 2).sort((a, b) => a.miles - b.miles).slice(0, 4);
  const ct = council && laCode ? council[laCode] : null;
  const bbRows = pcs.map((p) => bbJson?.[p.split(' ')[1]]).filter(Boolean) as number[][];
  const bb = bbRows.length ? [0, 1, 2].map((i) => Math.round(bbRows.reduce((a, r) => a + (r[i] ?? 0), 0) / bbRows.length)) : null;
  const worshipNear = (worship as { label: string; hit: any }[]).filter((w) => w.hit);
  const shown = fType || fYears ? applyFilters(sales, { types: fType ? [fType] : [], min: null, max: null, from: fYears ? new Date().getFullYear() - fYears : null, to: null, tenure: '', isNew: '', sort: 'date_desc' }) : sales;
  const cutoff = new Date(); cutoff.setFullYear(cutoff.getFullYear() - 3);
  const recent = sales.filter((s) => s.date >= cutoff.toISOString().slice(0, 10));
  const mid3 = median(recent.map((s) => s.price));
  const all = summarise(shown);
  const thisYear = new Date().getFullYear();
  const years = all.by_year.filter((y) => y.year >= thisYear - 9);
  const firstStation = (stations as any[])[0];
  const alsoOn = Object.keys(meta.streets).filter((s) => s !== name && meta.streets[s] === meta.streets[name]).slice(0, 10);
  const q = encodeURIComponent(`${nice}, ${o}`);

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <header className="bg-[#124E50] text-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <nav className="text-sm text-teal-100"><Link href={`/area/${o}`} className="hover:underline">{o}</Link> / {nice}</nav>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{nice}, {o}</h1>
          <p className="mt-1 text-teal-50">Everything Homeverb has for this street, from public records and live listings.{laName ? ` In ${laName}.` : ''}</p>
          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
            <div><dt className="text-xs text-teal-100">Middle sale price, last 3 years</dt><dd className="text-2xl font-bold">{mid3 != null ? gbp(mid3) : 'Not enough sales'}</dd></div>
            <div><dt className="text-xs text-teal-100">Sales recorded, last 3 years</dt><dd className="text-2xl font-bold">{recent.length}</dd></div>
            <div><dt className="text-xs text-teal-100">For sale now</dt><dd className="text-2xl font-bold">{forSale.length}</dd></div>
            <div><dt className="text-xs text-teal-100">To rent now</dt><dd className="text-2xl font-bold">{toRent.length}</dd></div>
            {firstStation && <div><dt className="text-xs text-teal-100">Walk to {firstStation.place.name}</dt><dd className="text-2xl font-bold">about {walkMinutes(firstStation.miles)} min</dd></div>}
          </dl>
        </div>
      </header>
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-4 py-3 text-sm font-medium text-slate-600 sm:px-6 lg:px-8">
          <a href="#sold" className="hover:text-teal-700">Sold prices</a><a href="#homes" className="hover:text-teal-700">For sale and to rent</a><a href="#around" className="hover:text-teal-700">Around the street</a>{hp && <a href="#area" className="hover:text-teal-700">Area prices</a>}
        </div>
      </nav>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_330px] lg:px-8">
        <div className="space-y-5">
          <Card id="sold" title="Sold prices on this street">
            {years.length >= 2 ? <><YearBars data={years} /><p className="mt-2 text-xs text-slate-500">Middle sale price each year. Years with only one or two sales can swing a lot.</p></> : <p className="text-sm text-slate-600">Too few recent sales for a chart.</p>}
            {all.by_type.length > 0 && <p className="mt-3 flex flex-wrap gap-2 text-xs">{all.by_type.map((t) => <span key={t.type} className="border border-slate-200 px-2 py-1 text-slate-600" style={{ borderRadius: 3 }}>{PROPERTY_TYPES[t.type] || t.type}: {t.count} sales, middle {gbp(t.median)}</span>)}</p>}
            <p className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              {[['', 'All'], ['D', 'Detached'], ['S', 'Semi-detached'], ['T', 'Terraced'], ['F', 'Flat']].map(([t, l]) => <Link key={l} href={chipHref(t, fYears)} className={`border px-2.5 py-1 ${fType === t ? 'border-[#124E50] bg-[#124E50] text-white' : 'border-slate-300 text-slate-700'}`} style={{ borderRadius: 3 }}>{l}</Link>)}
              <span className="mx-1 text-slate-300">|</span>
              {[[0, 'All years'], [2, '2 years'], [5, '5 years'], [10, '10 years']].map(([y, l]) => <Link key={String(l)} href={chipHref(fType, y as number)} className={`border px-2.5 py-1 ${fYears === y ? 'border-[#124E50] bg-[#124E50] text-white' : 'border-slate-300 text-slate-700'}`} style={{ borderRadius: 3 }}>{l}</Link>)}
            </p>
            <div className="mt-3">{shown.length === 0 ? <p className="text-sm text-slate-600">No sales match these filters.</p> : <SaleList sales={shown.slice(0, 12)} />}</div>
            <p className="mt-3 text-sm"><Link href={streetHref(o, name)} className="font-medium text-teal-700 hover:underline">All {sales.length.toLocaleString()} sales on {nice}</Link>. Each address links to its full sale history.</p>
          </Card>

          <Card id="homes" title="For sale and to rent on this street">
            {homes.length === 0 ? <p className="text-sm text-slate-600">No homes on {nice} are listed on Homeverb right now. <Link href={`/properties?location=${q}&listing_type=sale`} className="font-medium text-teal-700 hover:underline">Search homes near here</Link>.</p> : (
              <ul className="divide-y divide-slate-100 text-sm">
                {homes.map((h) => (
                  <li key={h.id} className="py-2"><Link href={`/properties/${h.id}`} className="font-medium text-teal-700 hover:underline">{h.address_line_1 || h.title}</Link>
                    <p className="text-slate-600">{h.price ? `${gbp(h.price)}${h.listing_type === 'rent' ? ' pcm' : ''}` : 'Price on request'}{h.bedrooms != null ? ` · ${h.bedrooms} bed` : ''}{h.listing_type === 'rent' ? ' · to rent' : ' · for sale'}</p></li>
                ))}
              </ul>
            )}
          </Card>

          <Card id="around" title="Around the street">
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div><p className="font-semibold text-slate-900">Stations</p>{(stations as any[]).length === 0 ? <p className="text-slate-600">None within 5 miles in our data.</p> : <ul className="mt-1 space-y-1 text-slate-600">{(stations as any[]).map(({ place, miles: m }) => <li key={place.name}>{place.name} · {m.toFixed(1)} mi, {walkMinutes(m)} min walk (est.)</li>)}</ul>}</div>
              <div><p className="font-semibold text-slate-900">Primary schools within a mile</p>{primary.length === 0 ? <p className="text-slate-600">None in our data.</p> : <List rows={primary} />}<p className="mt-1 text-xs text-slate-500">Each school&apos;s page links to its inspection reports.</p></div>
              <div><p className="font-semibold text-slate-900">Secondary schools within a mile</p>{secondary.length === 0 ? <p className="text-slate-600">None in our data.</p> : <List rows={secondary} />}</div>
              <div><p className="font-semibold text-slate-900">GP surgeries within a mile</p>{gpNear.length === 0 ? <p className="text-slate-600">None in our data.</p> : <List rows={gpNear} />}</div>
              <div><p className="font-semibold text-slate-900">Dental practices within a mile</p>{dentNear.length === 0 ? <p className="text-slate-600">None in our data.</p> : <List rows={dentNear} />}<p className="mt-1 text-xs text-slate-500">From the NHS directory. It does not say whether a practice is taking new patients. Ask the practice.</p></div>
              <div><p className="font-semibold text-slate-900">Pharmacies within a mile</p>{pharmNear.length === 0 ? <p className="text-slate-600">None in our data.</p> : <List rows={pharmNear} />}<p className="mt-1 text-xs text-slate-500">NHS community pharmacies. Check opening hours with the pharmacy.</p></div>
              <div><p className="font-semibold text-slate-900">Nearest hospital</p>{hospital ? <p className="text-slate-600">{hospital.place.name} · {hospital.miles.toFixed(1)} mi</p> : <p className="text-slate-600">None within 25 miles in our data.</p>}</div>
              <div><p className="font-semibold text-slate-900">Places of worship within a mile</p>{worshipNear.length === 0 ? <p className="text-slate-600">None in our data.</p> : <ul className="mt-1 space-y-1 text-slate-600">{worshipNear.map((w) => <li key={w.label}>{w.label}: {w.hit.place.name} · {w.hit.miles.toFixed(1)} mi</li>)}</ul>}</div>
              <div><p className="font-semibold text-slate-900">More about the area</p><p className="text-slate-600"><Link href={`/area/${o}`} className="text-teal-700 hover:underline">Area guide for {o}</Link> · <Link href={`/postcode/${sales[0].pc.replace(' ', '')}`} className="text-teal-700 hover:underline">Postcode {sales[0].pc}</Link></p></div>
            </div>
            <p className="mt-3 text-xs text-slate-500">Being near a school does not mean a place there. Walking times are estimates from distance. Homeverb does not grade schools.</p>
          </Card>

          {lat != null && lng != null && <Suspense fallback={null}><NearbyUniversities lat={lat} lng={lng} /></Suspense>}

          {(ct || bb) && (
            <Card title="Council tax and broadband">
              {ct && (<><p className="text-sm text-slate-600">Yearly council tax by band for {ct.n} ({ct.p.replace('-', '/')}). This is the council area, not this street.</p>
                <table className="mt-2 w-full text-center text-sm"><thead className="text-xs text-slate-500"><tr>{ct.l.map((b) => <th key={b} className="py-1 font-medium">{b}</th>)}</tr></thead><tbody><tr>{ct.b.map((v, i) => <td key={i} className="py-1 font-semibold">£{Math.round(v).toLocaleString('en-GB')}</td>)}</tr></tbody></table>
                <p className="mt-1 text-xs text-slate-500">Check a home&apos;s band with the council before you rely on it.</p></>)}
              {bb && (<div className={ct ? 'mt-4' : ''}><p className="text-sm font-semibold text-slate-900">Broadband on this street</p>
                <p className="text-sm text-slate-600">About {bb[0]}% of premises can get superfast (30 Mbit/s or more), {bb[1]}% ultrafast and {bb[2]}% gigabit. An average over {bbRows.length} {bbRows.length === 1 ? 'postcode' : 'postcodes'} from an Ofcom snapshot of September 2022. A single home can differ: use <a href="https://checker.ofcom.org.uk/" rel="noopener noreferrer" className="underline">Ofcom&apos;s checker</a>.</p></div>)}
            </Card>
          )}

          {agents.length > 0 && (
            <Card title="Estate agents nearby">
              <ul className="divide-y divide-slate-100 text-sm">{agents.map((a) => <li key={a.id} className="flex justify-between gap-3 py-1.5"><span><Link href={`/estate-agents/${a.slug}`} className="font-medium text-teal-700 hover:underline">{a.name}</Link><span className="block text-xs text-slate-500">{[a.street, a.city, a.postcode].filter(Boolean).join(', ')}</span></span><span className="shrink-0 text-slate-500">{a.miles.toFixed(1)} mi</span></li>)}</ul>
              <p className="mt-2 text-xs text-slate-500">Nearest first, within 2 miles. Homeverb does not rank or recommend agents.</p>
            </Card>
          )}

          {convs.length > 0 && (
            <Card title={`Conveyancers in ${o}`}>
              <ul className="divide-y divide-slate-100 text-sm">{convs.map((c) => <li key={c.id} className="flex justify-between gap-3 py-1.5"><Link href={`/conveyancers/${c.slug}`} className="font-medium text-teal-700 hover:underline">{c.name}</Link><span className="shrink-0 text-slate-500">{c.postcode}</span></li>)}</ul>
              <p className="mt-2 text-sm"><Link href={`/conveyancers?q=${encodeURIComponent(o)}`} className="font-medium text-teal-700 hover:underline">All firms in {o}</Link></p>
              <p className="mt-1 text-xs text-slate-500">{CONVEYANCER_NOTE}</p>
            </Card>
          )}

          {gyms.length > 0 && (
            <Card title="Gyms nearby">
              <ul className="divide-y divide-slate-100 text-sm">{gyms.map((g) => { const url = safeUrl(g.website); return <li key={g.id} className="flex justify-between gap-3 py-1.5"><span>{url ? <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-teal-700 hover:underline">{g.name}</a> : <span className="font-medium">{g.name}</span>}<span className="block text-xs text-slate-500">{gymAddress(g)}</span></span><span className="shrink-0 text-slate-500">{g.miles.toFixed(1)} mi</span></li>; })}</ul>
              <p className="mt-2 text-xs text-slate-500">{GYM_CREDIT}</p>
            </Card>
          )}

          {hp && (
            <Card id="area" title={`House prices across ${hp.name}`}>
              <p className="text-3xl font-bold text-slate-900">{gbp(hp.average_price)}</p>
              <p className="text-sm text-slate-600">Average price in {hp.name}. Over the last 12 months it changed by <span className={`font-semibold ${pctClass(hp.change_12m)}`}>{pct(hp.change_12m)}</span>. This is the council area, not this street.</p>
              <p className="mt-2 text-sm"><Link href={`/house-prices/${hp.slug}`} className="font-medium text-teal-700 hover:underline">Price history for {hp.name}</Link></p>
            </Card>
          )}
        </div>

        <aside className="space-y-5">
          {lat != null && lng != null && (
            <Card title="Map">
              <iframe title={`Map of ${nice}`} loading="lazy" className="h-56 w-full border-0" src={`https://www.openstreetmap.org/export/embed.html?bbox=${(lng - 0.006 / cos).toFixed(5)},${(lat - 0.004).toFixed(5)},${(lng + 0.006 / cos).toFixed(5)},${(lat + 0.004).toFixed(5)}&layer=mapnik&marker=${lat.toFixed(5)},${lng.toFixed(5)}`} />
              <p className="mt-1 text-xs text-slate-500">The marker is the middle of the street&apos;s postcodes. Map © OpenStreetMap contributors.</p>
            </Card>
          )}
          <StreetAlert street={nice} outcode={o} />
          <SellCta area={`${nice}, ${o}`} postcode={`${o} `} />
          {alsoOn.length > 0 && (
            <Card title="Nearby streets">
              <p className="flex flex-wrap gap-2 text-sm">{alsoOn.map((s) => <Link key={s} href={`/street/${o}/${slugify(s)}`} className="border border-slate-200 bg-white px-2.5 py-1 text-teal-700 hover:border-teal-600" style={{ borderRadius: 3 }}>{titleCase(s)}</Link>)}</p>
            </Card>
          )}
          <Card title="What this page cannot tell you">
            <p className="text-sm text-slate-600">The condition or size of a home, extensions since it sold, or what any home would sell for today. This is not a valuation. Sales that were never registered, or were registered late, are missing.</p>
          </Card>
        </aside>
      </main>
      <p className="mx-auto max-w-6xl px-4 pb-10 text-xs leading-relaxed text-slate-500 sm:px-6 lg:px-8">{SOLD_ATTRIBUTION} Postcode positions: contains OS data © Crown copyright and database right 2025, Royal Mail data © Royal Mail copyright and database right 2025, ONS Postcode Directory, Open Government Licence v3.0. The street&apos;s position is the middle of its postcodes.</p>
      <PublicFooter />
    </div>
  );
}
