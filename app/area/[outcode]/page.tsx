export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { createPublicClient } from '@/lib/supabase/public';
import { getOutcode, toSales } from '@/lib/sold-store';
import { gbp, titleCase } from '@/lib/sold-utils';
import { SITE_URL } from '@/lib/site';
import { milesBetween, nearestPlaces, placesInBounds, walkMinutes } from '@/lib/places';
import { pct, pctClass } from '@/lib/hpi-utils';
import { lookupOutcode } from '@/lib/postcodes';

const OUT = /^[A-Z]{1,2}[0-9][A-Z0-9]?$/;
const day = { next: { revalidate: 86400 } } as RequestInit;

async function json<T>(url: string, init: RequestInit = day): Promise<T | null> {
  try {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(4000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}

export async function generateMetadata({ params }: { params: { outcode: string } }): Promise<Metadata> {
  const o = params.outcode.toUpperCase();
  return {
    title: `${o} area guide: house prices, council tax, broadband, stations and schools | Homeverb`,
    description: `Facts about the ${o} postcode district in one place: sold prices, homes for sale and to rent, council tax by band, broadband coverage, nearby stations and schools.`,
  };
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="mb-3 text-lg font-bold text-slate-900">{title}</h2>{children}</section>;
}

export default async function AreaGuide({ params }: { params: { outcode: string } }) {
  const o = params.outcode.toUpperCase();
  if (!OUT.test(o)) notFound();
  const meta = await getOutcode(o);
  if (!meta) notFound();
  const sales = toSales(meta.recent);
  const samplePc = sales[0]?.pc;
  const oc = await lookupOutcode(o);
  const [geo, pcj] = oc ? [null, null] : await Promise.all([
    json<{ result?: { latitude: number; longitude: number; admin_district: string[]; country: string[] } }>(`https://api.postcodes.io/outcodes/${o}`),
    samplePc ? json<{ result?: { codes?: { admin_district?: string } } }>(`https://api.postcodes.io/postcodes/${encodeURIComponent(samplePc.replace(/\s+/g, ''))}`) : Promise.resolve(null),
  ]);
  const lat = oc?.lat ?? geo?.result?.latitude, lng = oc?.lng ?? geo?.result?.longitude;
  const laName = oc?.laName || geo?.result?.admin_district?.[0] || null;
  const laCode = oc?.laCode || pcj?.result?.codes?.admin_district || null;
  const sb = createPublicClient();

  const [homes, hpi, unis, council, bb, stations, schoolsAll] = await Promise.all([
    sb.from('properties').select('listing_type, market, student_let, agents:agency_id!inner(status)').ilike('postcode', `${o} %`).in('status', ['available', 'under_offer']).eq('agents.status', 'approved').limit(1000),
    laCode ? sb.from('hpi_latest').select('name, slug, average_price, change_12m, month').eq('code', laCode).maybeSingle() : Promise.resolve({ data: null as any }),
    lat != null && lng != null
      ? sb.from('universities').select('slug, name, latitude, longitude').gte('latitude', lat - 3 / 69).lte('latitude', lat + 3 / 69).gte('longitude', lng - 3 / (69 * Math.cos((lat * Math.PI) / 180))).lte('longitude', lng + 3 / (69 * Math.cos((lat * Math.PI) / 180))).limit(30)
      : Promise.resolve({ data: [] as any[] }),
    laCode ? json<Record<string, { n: string; p: string; l: string[]; b: number[]; src: [string, string] }>>(`${SITE_URL}/council-tax/index.json`) : Promise.resolve(null),
    json<Record<string, number[]>>(`${SITE_URL}/broadband/${o}.json`),
    lat != null && lng != null ? nearestPlaces('stations', lat, lng, 5, 4) : Promise.resolve([]),
    lat != null && lng != null ? placesInBounds('schools', { south: lat - 1 / 69, north: lat + 1 / 69, west: lng - 1 / (69 * Math.cos((lat * Math.PI) / 180)), east: lng + 1 / (69 * Math.cos((lat * Math.PI) / 180)) }) : Promise.resolve([]),
  ]);

  const rows = (homes.data || []) as any[];
  const nSale = rows.filter((r) => r.market === 'residential' && r.listing_type === 'sale').length;
  const nRent = rows.filter((r) => r.market === 'residential' && r.listing_type === 'rent' && !r.student_let).length;
  const nStudent = rows.filter((r) => r.student_let).length;
  const nCommercial = rows.filter((r) => r.market === 'commercial').length;

  const years = Object.entries(meta.stats).map(([y, v]) => ({ y: Number(y), n: v[0], median: v[1] })).sort((a, b) => b.y - a.y).slice(0, 6);
  const town = meta.towns?.[0]?.[0];
  const ct = council && laCode ? council[laCode] : null;
  const unisNear = ((unis.data || []) as any[]).map((u) => ({ ...u, miles: milesBetween(lat!, lng!, Number(u.latitude), Number(u.longitude)) })).filter((u) => u.miles <= 3).sort((a, b) => a.miles - b.miles).slice(0, 4);
  const schoolsNear = (schoolsAll as any[]).map((p) => ({ p, miles: milesBetween(lat!, lng!, p.lat, p.lng) })).filter((x) => x.miles <= 1);
  const phases = new Map<string, number>();
  for (const s of schoolsNear) phases.set(s.p.sub || 'Other', (phases.get(s.p.sub || 'Other') || 0) + 1);
  const bbVals = bb ? Object.values(bb) : [];
  const avg = (i: number) => { const v = bbVals.map((x) => x[i]).filter((x) => typeof x === 'number'); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  const bbSf = avg(0), bbUf = avg(1), bbGig = avg(2);
  const hp = hpi.data as { name: string; slug: string; average_price: number; change_12m: number | null; month: string } | null;
  const q = encodeURIComponent(o);

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">{o} area guide{town ? `: ${titleCase(town)}` : ''}</h1>
        <p className="mt-2 text-slate-600">Facts about the {o} postcode district{laName ? `, in ${laName}` : ''}, gathered from official data. These are area figures, not a verdict on any street or home.</p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['For sale', nSale, `/properties?location=${q}&listing_type=sale`],
            ['To rent', nRent, `/properties?location=${q}&listing_type=rent`],
            ['Student', nStudent, `/properties?location=${q}&listing_type=rent`],
            ['Commercial', nCommercial, `/commercial/properties?location=${q}`],
          ].map(([l, n, href]) => (
            <Link key={l as string} href={href as string} className="rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-500">
              <p className="text-2xl font-bold text-slate-900">{n as number}</p>
              <p className="text-sm text-slate-600">{l as string} on Homeverb</p>
            </Link>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card title="Sold prices">
            <p className="text-sm text-slate-600">{meta.n.toLocaleString('en-GB')} sales recorded since 1995. Median price paid, by year:</p>
            <table className="mt-2 w-full text-sm"><tbody className="divide-y divide-slate-100">{years.map((r) => (<tr key={r.y}><td className="py-1.5">{r.y}</td><td className="py-1.5 text-slate-500">{r.n.toLocaleString('en-GB')} sales</td><td className="py-1.5 text-right font-semibold">{gbp(r.median)}</td></tr>))}</tbody></table>
            <p className="mt-2 text-xs text-slate-500">The latest year is not complete.</p>
            <p className="mt-3 text-sm"><Link href={`/sold-prices/area/${o}`} className="font-medium text-teal-700 hover:underline">Every street and recent sale in {o}</Link></p>
          </Card>

          {hp && (
            <Card title={`House prices across ${hp.name}`}>
              <p className="text-3xl font-bold text-slate-900">{gbp(hp.average_price)}</p>
              <p className="text-sm text-slate-600">Average price in {hp.name}. Over the last 12 months it changed by <span className={`font-semibold ${pctClass(hp.change_12m)}`}>{pct(hp.change_12m)}</span>.</p>
              <p className="mt-3 text-sm"><Link href={`/house-prices/${hp.slug}`} className="font-medium text-teal-700 hover:underline">Price history for {hp.name}</Link></p>
            </Card>
          )}

          {ct && (
            <Card title={`Council tax in ${ct.n}`}>
              <p className="text-sm text-slate-600">Yearly charge by band for {ct.p.replace('-', '/')}. The council area, not this district alone.</p>
              <table className="mt-2 w-full text-center text-sm">
                <thead className="text-xs text-slate-500"><tr>{ct.l.map((b) => <th key={b} className="py-1 font-medium">{b}</th>)}</tr></thead>
                <tbody><tr>{ct.b.map((v, i) => <td key={i} className="py-1 font-semibold">£{Math.round(v).toLocaleString('en-GB')}</td>)}</tr></tbody>
              </table>
              <p className="mt-2 text-xs text-slate-500">Check a home&apos;s band with the council before you rely on it.</p>
            </Card>
          )}

          {bbSf != null && (
            <Card title="Broadband">
              <p className="text-sm text-slate-600">Average share of homes and businesses in {o} postcodes that can get each speed:</p>
              <ul className="mt-2 space-y-1 text-sm">
                <li className="flex justify-between"><span>Superfast, 30 Mbit/s or more</span><b>{bbSf}%</b></li>
                {bbUf != null && <li className="flex justify-between"><span>Ultrafast, 300 Mbit/s or more</span><b>{bbUf}%</b></li>}
                {bbGig != null && <li className="flex justify-between"><span>Gigabit</span><b>{bbGig}%</b></li>}
              </ul>
              <p className="mt-2 text-xs text-slate-500">Ofcom coverage snapshot of September 2022, so networks built since are not included. What one home can get depends on the address: use <a href="https://checker.ofcom.org.uk/" rel="noopener noreferrer" className="underline">Ofcom&apos;s checker</a>.</p>
            </Card>
          )}

          {stations.length > 0 && (
            <Card title="Stations nearby">
              <ul className="space-y-1.5 text-sm">
                {stations.map(({ place, miles }) => (
                  <li key={place.name} className="flex justify-between gap-3"><span>{place.name} <span className="text-slate-500">· {place.detail}</span></span><span className="shrink-0 text-slate-600">{miles.toFixed(1)} mi · {walkMinutes(miles)} min walk (est.)</span></li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-slate-500">Distances are measured from the middle of the district, not from a particular home.</p>
            </Card>
          )}

          {schoolsNear.length > 0 && (
            <Card title="Schools within a mile">
              <p className="text-sm text-slate-600">{schoolsNear.length} {schoolsNear.length === 1 ? 'school' : 'schools'} within a mile of the middle of {o}: {Array.from(phases.entries()).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(', ')}.</p>
              <ul className="mt-2 space-y-1 text-sm">
                {schoolsNear.sort((a, b) => a.miles - b.miles).slice(0, 6).map(({ p, miles }) => (
                  <li key={p.name} className="flex justify-between gap-3">{p.href ? <Link href={p.href} className="text-teal-700 hover:underline">{p.name}</Link> : <span>{p.name}</span>}<span className="shrink-0 text-slate-500">{miles.toFixed(1)} mi</span></li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-slate-500">Being near a school does not mean a place there. Check the school&apos;s admissions rules and the council.</p>
            </Card>
          )}

          {unisNear.length > 0 && (
            <Card title="Universities nearby">
              <ul className="space-y-1.5 text-sm">
                {unisNear.map((u) => (<li key={u.slug} className="flex justify-between gap-3"><Link href={`/student/${u.slug}`} className="text-teal-700 hover:underline">{u.name}</Link><span className="shrink-0 text-slate-600">{u.miles.toFixed(1)} mi</span></li>))}
              </ul>
              <p className="mt-2 text-xs text-slate-500">Straight-line distance to the main campus.</p>
            </Card>
          )}
        </div>

        <div className="mt-8 flex flex-wrap gap-3 text-sm">
          <Link href={`/properties?location=${q}&listing_type=sale`} className="rounded-lg bg-[#124E50] px-4 py-2 font-semibold text-white">Homes for sale in {o}</Link>
          <Link href={`/properties?location=${q}&listing_type=rent`} className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700">Homes to rent in {o}</Link>
          <Link href="/compare-areas" className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700">Compare areas</Link>
        </div>

        <p className="mt-8 text-xs leading-relaxed text-slate-500">
          Sources: sold prices contain HM Land Registry data © Crown copyright and database right, Open Government Licence v3.0; house price index from HM Land Registry and ONS, same licence; council tax from CouncilData under CC BY 4.0; broadband from Ofcom Connected Nations open data; stations and schools from official open data; listings counts are live Homeverb listings with a matching postcode. See <Link href="/data-sources" className="underline">data sources</Link>.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
