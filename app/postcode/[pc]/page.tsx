export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { createPublicClient } from '@/lib/supabase/public';
import { getSectorRaw, toSales } from '@/lib/sold-store';
import { gbp, niceDate, soldAddress } from '@/lib/sold-utils';
import { SITE_URL } from '@/lib/site';
import { haversineMiles } from '@/lib/property-utils';
import { GYM_CREDIT, gymAddress, gymHost, safeUrl } from '@/lib/gym-utils';
import { milesBetween, nearestPlaces, placesInBounds, walkMinutes } from '@/lib/places';
import { pct, pctClass } from '@/lib/hpi-utils';
import { lookupPostcodeWithFallback, nearbyPostcodes, splitPostcode } from '@/lib/postcodes';
import { CONVEYANCER_NOTE } from '@/lib/conveyancers';

const day = { next: { revalidate: 86400 } } as RequestInit;
async function json<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { ...day, signal: AbortSignal.timeout(4000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}

export async function generateMetadata({ params }: { params: { pc: string } }): Promise<Metadata> {
  const s = splitPostcode(params.pc);
  if (!s) return { title: 'Postcode not found' };
  const pc = `${s.out} ${s.inn}`;
  return {
    title: `${pc}: homes for sale, sold prices, estate agents and more | Homeverb`,
    description: `Everything for ${pc} in one place: homes for sale and to rent, sold prices, nearby estate agents and conveyancers, council tax, broadband, stations and schools.`,
    alternates: { canonical: `${SITE_URL}/postcode/${s.out}${s.inn}` },
  };
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border border-slate-200 bg-white p-5" style={{ borderRadius: 3 }}><h2 className="mb-3 text-lg font-bold text-slate-900">{title}</h2>{children}</section>;
}

export default async function PostcodeHub({ params }: { params: { pc: string } }) {
  const s = splitPostcode(params.pc);
  if (!s) notFound();
  const here = await lookupPostcodeWithFallback(`${s.out}${s.inn}`);
  if (!here) notFound();
  const pc = here.pc, { lat, lng } = here, out = s.out;
  const slug = `${s.out}${s.inn}`;
  const cos = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const sb = createPublicClient();
  const d1 = 1 / 69, d1l = d1 / cos, d3 = 3 / 69, d3l = d3 / cos;

  const [homesRes, soldRaw, agentsRes, gymsRes, convRes, hpiRes, council, bb, stations, schoolsAll, near] = await Promise.all([
    sb.from('properties').select('id, listing_type, price, price_qualifier, title, address_line_1, town, postcode, bedrooms, property_type, latitude, longitude, agents:agency_id!inner(status)')
      .eq('market', 'residential').in('status', ['available', 'under_offer']).eq('agents.status', 'approved')
      .gte('latitude', lat - d1).lte('latitude', lat + d1).gte('longitude', lng - d1l).lte('longitude', lng + d1l).limit(80),
    getSectorRaw(s.out, s.inn[0]),
    sb.from('agency_directory_public').select('id, slug, name, street, city, postcode, latitude, longitude, category')
      .eq('category', 'Real estate agent').gte('latitude', lat - d3).lte('latitude', lat + d3).gte('longitude', lng - d3l).lte('longitude', lng + d3l).limit(200),
    sb.from('gym_directory_public').select('id, slug, name, street, city, postcode, website, latitude, longitude')
      .gte('latitude', lat - d3).lte('latitude', lat + d3).gte('longitude', lng - d3l).lte('longitude', lng + d3l).limit(100),
    sb.from('conveyancers_public').select('id, name, slug, town, postcode').ilike('postcode', `${out} %`).order('name').limit(12),
    here.laCode ? sb.from('hpi_latest').select('name, slug, average_price, change_12m').eq('code', here.laCode).maybeSingle() : Promise.resolve({ data: null as any }),
    here.laCode ? json<Record<string, { n: string; p: string; l: string[]; b: number[] }>>(`${SITE_URL}/council-tax/index.json`) : Promise.resolve(null),
    json<Record<string, number[]>>(`${SITE_URL}/broadband/${out}.json`),
    nearestPlaces('stations', lat, lng, 3, 5),
    placesInBounds('schools', { south: lat - d1, north: lat + d1, west: lng - d1l, east: lng + d1l }),
    nearbyPostcodes(pc, 12),
  ]);

  const compact = (x: string | null) => (x || '').toUpperCase().replace(/\s+/g, '');
  const homes = ((homesRes.data || []) as any[]).map((h) => ({ ...h, miles: haversineMiles(lat, lng, Number(h.latitude), Number(h.longitude)), same: compact(h.postcode) === slug }))
    .sort((a, b) => Number(b.same) - Number(a.same) || a.miles - b.miles).slice(0, 8);
  const nSame = homes.filter((h) => h.same).length;
  const sales = (soldRaw ? toSales(soldRaw) : []).filter((x) => x.pc === pc);
  const agents = ((agentsRes.data || []) as any[]).map((a) => ({ ...a, miles: haversineMiles(lat, lng, Number(a.latitude), Number(a.longitude)) })).filter((a) => a.miles <= 3).sort((a, b) => a.miles - b.miles).slice(0, 8);
  const gyms = ((gymsRes.data || []) as any[]).map((g) => ({ ...g, miles: haversineMiles(lat, lng, Number(g.latitude), Number(g.longitude)) })).filter((g) => g.miles <= 3).sort((a, b) => a.miles - b.miles).slice(0, 6);
  const convs = (convRes.data || []) as any[];
  const ct = council && here.laCode ? council[here.laCode] : null;
  const hp = hpiRes.data as { name: string; slug: string; average_price: number; change_12m: number | null } | null;
  const bv = bb?.[s.inn] || null;
  const schools = (schoolsAll as any[]).map((p) => ({ p, miles: milesBetween(lat, lng, p.lat, p.lng) })).filter((x) => x.miles <= 1).sort((a, b) => a.miles - b.miles);
  const q = encodeURIComponent(pc);

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <nav className="mb-3 text-sm text-slate-500"><Link href="/postcode" className="hover:underline">Postcode search</Link> / <Link href={`/area/${out}`} className="hover:underline">{out}</Link> / {pc}</nav>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{pc}</h1>
        <p className="mt-1 text-slate-600">{here.laName ? `In ${here.laName}. ` : ''}Everything Homeverb has for this postcode and the area around it.</p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <Link href={`/properties?location=${q}&listing_type=sale`} className="bg-[#124E50] px-4 py-2 font-semibold text-white" style={{ borderRadius: 3 }}>Homes for sale near {pc}</Link>
          <Link href={`/properties?location=${q}&listing_type=rent`} className="border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700" style={{ borderRadius: 3 }}>Homes to rent</Link>
          <Link href={`/sold-prices/postcode/${slug}`} className="border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700" style={{ borderRadius: 3 }}>All sold prices</Link>
          <Link href="/valuation" className="border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700" style={{ borderRadius: 3 }}>Ask agents for a valuation</Link>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <Card title="Homes for sale and to rent">
            {homes.length === 0 ? <p className="text-sm text-slate-600">No homes are listed on Homeverb within a mile of {pc} right now.</p> : (
              <>
                <p className="text-sm text-slate-600">{nSame > 0 ? `${nSame} in ${pc}${homes.length > nSame ? ', then the nearest others' : ''}.` : `None in ${pc} itself. The nearest within a mile:`}</p>
                <ul className="mt-2 divide-y divide-slate-100 text-sm">
                  {homes.map((h) => (
                    <li key={h.id} className="py-2">
                      <Link href={`/properties/${h.id}`} className="font-medium text-teal-700 hover:underline">{h.address_line_1 || h.title}</Link>
                      <p className="text-slate-600">{h.price ? `${gbp(h.price)}${h.listing_type === 'rent' ? ' pcm' : ''}` : 'Price on request'} · {h.bedrooms != null ? `${h.bedrooms} bed · ` : ''}{h.same ? pc : `${h.miles.toFixed(1)} mi away`}</p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          <Card title="Sold prices">
            {sales.length === 0 ? (
              <p className="text-sm text-slate-600">No sales are recorded for {pc}. <Link href={`/sold-prices/area/${out}`} className="font-medium text-teal-700 hover:underline">See sales across {out}</Link>.</p>
            ) : (
              <>
                <p className="text-sm text-slate-600">{sales.length} {sales.length === 1 ? 'sale' : 'sales'} recorded at this postcode. The latest:</p>
                <ul className="mt-2 divide-y divide-slate-100 text-sm">
                  {sales.slice(0, 6).map((x, i) => (
                    <li key={i} className="flex justify-between gap-3 py-1.5"><span>{soldAddress(x)}<span className="block text-xs text-slate-500">{niceDate(x.date)}</span></span><span className="shrink-0 font-semibold">{gbp(x.price)}</span></li>
                  ))}
                </ul>
                <p className="mt-2 text-sm"><Link href={`/sold-prices/postcode/${slug}`} className="font-medium text-teal-700 hover:underline">Every sale at {pc}</Link></p>
              </>
            )}
          </Card>

          <Card title="Estate agents nearby">
            {agents.length === 0 ? <p className="text-sm text-slate-600">No estate agents in the Homeverb directory within 3 miles.</p> : (
              <>
                <ul className="divide-y divide-slate-100 text-sm">
                  {agents.map((a) => (
                    <li key={a.id} className="flex justify-between gap-3 py-1.5">
                      <span><Link href={`/estate-agents/${a.slug}`} className="font-medium text-teal-700 hover:underline">{a.name}</Link><span className="block text-xs text-slate-500">{[a.street, a.city, a.postcode].filter(Boolean).join(', ')}</span></span>
                      <span className="shrink-0 text-slate-500">{a.miles.toFixed(1)} mi</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-slate-500">Nearest first. Homeverb does not rank or recommend agents.</p>
              </>
            )}
          </Card>

          <Card title={`Conveyancers in ${out}`}>
            {convs.length === 0 ? (
              <p className="text-sm text-slate-600">No firms with an office in {out} are listed. <Link href="/conveyancers" className="font-medium text-teal-700 hover:underline">Search all conveyancers</Link>.</p>
            ) : (
              <>
                <ul className="divide-y divide-slate-100 text-sm">
                  {convs.map((c) => (
                    <li key={c.id} className="flex justify-between gap-3 py-1.5"><Link href={`/conveyancers/${c.slug}`} className="font-medium text-teal-700 hover:underline">{c.name}</Link><span className="shrink-0 text-slate-500">{c.postcode}</span></li>
                  ))}
                </ul>
                <p className="mt-2 text-sm"><Link href={`/conveyancers?q=${encodeURIComponent(out)}`} className="font-medium text-teal-700 hover:underline">All firms in {out}</Link></p>
                <p className="mt-1 text-xs text-slate-500">{CONVEYANCER_NOTE}</p>
              </>
            )}
          </Card>

          {ct && (
            <Card title={`Council tax in ${ct.n}`}>
              <p className="text-sm text-slate-600">Yearly charge by band for {ct.p.replace('-', '/')}. This is the council area, not this postcode alone.</p>
              <table className="mt-2 w-full text-center text-sm">
                <thead className="text-xs text-slate-500"><tr>{ct.l.map((b) => <th key={b} className="py-1 font-medium">{b}</th>)}</tr></thead>
                <tbody><tr>{ct.b.map((v, i) => <td key={i} className="py-1 font-semibold">£{Math.round(v).toLocaleString('en-GB')}</td>)}</tr></tbody>
              </table>
              <p className="mt-2 text-xs text-slate-500">Check a home&apos;s band with the council before you rely on it.</p>
            </Card>
          )}

          {bv && (
            <Card title="Broadband at this postcode">
              <ul className="space-y-1 text-sm">
                <li className="flex justify-between"><span>Superfast, 30 Mbit/s or more</span><b>{bv[0] ?? 0}%</b></li>
                <li className="flex justify-between"><span>Ultrafast, 300 Mbit/s or more</span><b>{bv[1] ?? 0}%</b></li>
                <li className="flex justify-between"><span>Gigabit</span><b>{bv[2] ?? 0}%</b></li>
              </ul>
              <p className="mt-2 text-xs text-slate-500">Share of premises that can get each speed, from an Ofcom snapshot of September 2022. A single home can differ: use <a href="https://checker.ofcom.org.uk/" rel="noopener noreferrer" className="underline">Ofcom&apos;s checker</a>.</p>
            </Card>
          )}

          {gyms.length > 0 && (
            <Card title="Gyms nearby">
              <p className="text-sm text-slate-600">The closest gyms within 3 miles.</p>
              <ul className="mt-2 divide-y divide-slate-100 text-sm">
                {gyms.map((g) => {
                  const url = safeUrl(g.website);
                  return (
                    <li key={g.id} className="flex justify-between gap-3 py-1.5">
                      <span>{url ? <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-teal-700 hover:underline">{g.name}</a> : <span className="font-medium">{g.name}</span>}<span className="block text-xs text-slate-500">{gymAddress(g)}</span></span>
                      <span className="shrink-0 text-slate-500">{g.miles.toFixed(1)} mi</span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-sm"><Link href={`/gyms?q=${q}&radius=3`} className="font-medium text-teal-700 hover:underline">See all gyms near {pc}</Link></p>
              <p className="mt-1 text-xs text-slate-500">{GYM_CREDIT}</p>
            </Card>
          )}

          {stations.length > 0 && (
            <Card title="Stations nearby">
              <ul className="space-y-1.5 text-sm">
                {stations.map(({ place, miles }) => (
                  <li key={place.name} className="flex justify-between gap-3"><span>{place.name} <span className="text-slate-500">· {place.detail}</span></span><span className="shrink-0 text-slate-600">{miles.toFixed(1)} mi · {walkMinutes(miles)} min walk (est.)</span></li>
                ))}
              </ul>
            </Card>
          )}

          {schools.length > 0 && (
            <Card title="Schools within a mile">
              <p className="text-sm text-slate-600">{schools.length} {schools.length === 1 ? 'school' : 'schools'}. The nearest:</p>
              <ul className="mt-2 space-y-1 text-sm">
                {schools.slice(0, 6).map(({ p, miles }) => (
                  <li key={p.name} className="flex justify-between gap-3">{p.href ? <Link href={p.href} className="text-teal-700 hover:underline">{p.name}</Link> : <span>{p.name}</span>}<span className="shrink-0 text-slate-500">{miles.toFixed(1)} mi</span></li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-slate-500">Being near a school does not mean a place there. Check admissions rules with the school and council.</p>
            </Card>
          )}

          {hp && (
            <Card title={`House prices across ${hp.name}`}>
              <p className="text-3xl font-bold text-slate-900">{gbp(hp.average_price)}</p>
              <p className="text-sm text-slate-600">Average price in {hp.name}. Over the last 12 months it changed by <span className={`font-semibold ${pctClass(hp.change_12m)}`}>{pct(hp.change_12m)}</span>.</p>
              <p className="mt-3 text-sm"><Link href={`/house-prices/${hp.slug}`} className="font-medium text-teal-700 hover:underline">Price history for {hp.name}</Link></p>
            </Card>
          )}
        </div>

        {near.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-2 text-lg font-bold text-slate-900">Nearby postcodes</h2>
            <p className="flex flex-wrap gap-2 text-sm">
              {near.map((n) => <Link key={n.pc} href={`/postcode/${n.pc.replace(' ', '')}`} className="border border-slate-200 bg-white px-2.5 py-1 text-teal-700 hover:border-teal-600" style={{ borderRadius: 3 }}>{n.pc}</Link>)}
            </p>
          </section>
        )}

        <p className="mt-8 text-xs leading-relaxed text-slate-500">
          Postcode positions: contains OS data © Crown copyright and database right 2025, Royal Mail data © Royal Mail copyright and database right 2025, ONS Postcode Directory (February 2025), Open Government Licence v3.0; postcodes created since then are looked up from postcodes.io. Sold prices contain HM Land Registry data © Crown copyright and database right, Open Government Licence v3.0. Council tax from CouncilData under CC BY 4.0. Broadband from Ofcom Connected Nations open data. Stations and schools from official open data. Homeverb does not rank or recommend estate agents or conveyancers.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
