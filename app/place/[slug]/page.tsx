export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { PlaceMapCard } from '@/components/places/place-map';
import { AffordabilityPanel, type AffordabilityData } from '@/components/places/affordability-panel';
import { createPublicClient } from '@/lib/supabase/public';
import { PLACE_COLS, PLACE_SECTIONS, paras, type PlaceProfile } from '@/lib/places-profile';
import { SITE_URL } from '@/lib/site';
import { pct, pctClass } from '@/lib/hpi-utils';

async function load(slug: string) {
  const sb = createPublicClient();
  const { data } = await sb.from('place_profiles').select(PLACE_COLS).eq('slug', slug).eq('status', 'approved').maybeSingle();
  return (data as unknown as PlaceProfile) || null;
}
async function json<T>(url: string): Promise<T | null> {
  try { const r = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(4000) } as RequestInit); return r.ok ? ((await r.json()) as T) : null; } catch { return null; }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await load(params.slug);
  if (!p) return { title: 'Area guide', robots: { index: false } };
  return { title: `${p.seo?.title || `${p.name} area guide`} | Homeverb`, description: p.seo?.description, alternates: { canonical: `${SITE_URL}/place/${p.slug}` } };
}

const card = 'rounded-[3px] border border-slate-200 bg-white p-4';
function Block({ id, title, text, children }: { id: string; title: string; text: string; children?: React.ReactNode }) {
  const ps = paras(text);
  return (
    <section id={id} className={`${card} scroll-mt-20`}>
      <h2 className="mb-2 text-lg font-bold text-slate-900">{title}</h2>
      {children}
      {ps[0] && <p className="mb-2 leading-relaxed text-slate-700">{ps[0]}</p>}
      {ps.length > 1 && (
        <details className="group"><summary className="cursor-pointer text-sm font-semibold text-teal-800">Read more</summary><div className="mt-2 space-y-2 leading-relaxed text-slate-700">{ps.slice(1).map((t, i) => <p key={i}>{t}</p>)}</div></details>
      )}
    </section>
  );
}
const List = ({ items }: { items: { head: string; note?: string }[] }) => (
  <ul className="mb-3 divide-y divide-slate-100 text-sm">{items.map((i) => <li key={i.head} className="py-1.5"><span className="font-medium text-slate-900">{i.head}</span>{i.note ? <span className="text-slate-600">: {i.note}</span> : null}</li>)}</ul>
);

export default async function PlacePage({ params }: { params: { slug: string } }) {
  const p = await load(params.slug);
  if (!p) notFound();
  const sb = createPublicClient();
  const { data: hpi } = await sb.from('hpi_latest').select('code, name, slug, average_price, change_12m, month').eq('level', 'local_authority').eq('name', p.local_authority).maybeSingle();
  const council = hpi ? await json<Record<string, { n: string; p: string; l: string[]; b: number[] }>>(`${SITE_URL}/council-tax/index.json`) : null;
  const ct = hpi && council ? council[(hpi as any).code] : null;
  const afford = hpi ? await json<AffordabilityData>(`${SITE_URL}/affordability/${(hpi as any).code}.json`) : null;
  const price = hpi ? Number((hpi as any).average_price) : null;
  const q = encodeURIComponent(p.name);
  const nav: [string, string][] = [['History', 'history'], ['Getting around', 'transport'], ['Schools', 'education'], ['Things to see', 'culture'], ['Living here', 'living'], ['House prices', 'prices'], ...(afford ? [['Affordability', 'affordability'] as [string, string]] : [])];
  const s = p.sections;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Place', name: p.name, description: p.summary, url: `${SITE_URL}/place/${p.slug}`,
    ...(p.latitude && p.longitude ? { geo: { '@type': 'GeoCoordinates', latitude: p.latitude, longitude: p.longitude } } : {}),
    containedInPlace: { '@type': 'AdministrativeArea', name: p.county },
  };
  const facts = [...p.facts, ...(p.population?.figure ? [{ label: 'Population', value: `${p.population.figure} (${p.population.year}, ${p.population.geography})` }] : [])];
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6">
        <nav className="mb-2 flex items-center gap-1 text-xs text-slate-500" aria-label="Breadcrumb"><Link href="/place" className="text-teal-800 hover:underline">Area guides</Link><ChevronRight className="h-3 w-3" aria-hidden />{p.county}<ChevronRight className="h-3 w-3" aria-hidden />{p.name}</nav>
        <h1 className="text-3xl font-bold text-slate-900">{p.name} area guide</h1>
        {p.summary && <p className="mb-4 mt-1 max-w-[70ch] text-lg text-slate-600">{p.summary}</p>}
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Link href={`/properties?location=${q}&listing_type=sale`} className={card}><span className="block text-sm text-slate-500">Homes for sale</span><span className="font-semibold text-teal-800">Search {p.name}</span></Link>
          <Link href={`/properties?location=${q}&listing_type=rent`} className={card}><span className="block text-sm text-slate-500">Homes to rent</span><span className="font-semibold text-teal-800">Search {p.name}</span></Link>
          <div className={card}><span className="block text-sm text-slate-500">Average price, {p.local_authority}</span><span className="text-xl font-bold text-slate-900">{price ? `£${price.toLocaleString('en-GB')}` : 'Not available'}</span></div>
          <div className={card}><span className="block text-sm text-slate-500">Council tax Band D{ct ? `, ${ct.p.replace('-', '/')}` : ''}</span><span className="text-xl font-bold text-slate-900">{ct ? `£${Math.round(ct.b[3]).toLocaleString('en-GB')}` : 'Not available'}</span></div>
        </div>
        <div className="mb-4 flex gap-0 overflow-x-auto border-b border-slate-300 text-sm font-semibold text-slate-600">{nav.map(([l, id]) => <a key={id} href={`#${id}`} className="whitespace-nowrap px-4 py-2.5 hover:text-teal-800">{l}</a>)}</div>
        <div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">
          <div className="grid items-start gap-4 md:grid-cols-2">
            <section className={`${card} md:col-span-2`}>
              <h2 className="mb-2 text-lg font-bold text-slate-900">At a glance</h2>
              <dl className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">{facts.map((f) => <div key={f.label} className="border-t border-slate-100 py-2.5 text-sm"><dt className="text-xs text-slate-500">{f.label}</dt><dd className="text-slate-900">{f.value}</dd></div>)}</dl>
              {p.population?.source_url && <p className="mt-1 text-xs text-slate-500"><a href={p.population.source_url} rel="noopener noreferrer" className="underline">Population source</a></p>}
            </section>
            <div className="md:col-span-2"><Block id="about" title={`About ${p.name}`} text={s.introduction} /></div>
            <Block id="history" title="History" text={s.history} />
            <Block id="transport" title="Getting around" text={s.transport}>{p.lists.getting_around && <List items={p.lists.getting_around.map((i) => ({ head: i.mode, note: i.text }))} />}</Block>
            <Block id="geography" title="Where it is" text={s.geography} />
            <Block id="education" title="Schools and education" text={s.education} />
            <Block id="culture" title="Things to see" text={s.culture}>{p.lists.things_to_see && <List items={p.lists.things_to_see.map((i) => ({ head: i.name, note: i.note }))} />}</Block>
            <Block id="economy" title="Economy" text={s.economy} />
            <Block id="amenities" title="Shops and local services" text={s.amenities} />
            <Block id="living" title={`Living in ${p.name}`} text={s.living}>{p.lists.housing && <List items={p.lists.housing.map((i) => ({ head: i.name, note: i.note }))} />}</Block>
            {afford && <AffordabilityPanel d={afford} place={p.name} />}
          </div>
          <aside>
            {p.latitude && p.longitude && <PlaceMapCard lat={Number(p.latitude)} lng={Number(p.longitude)} name={p.name} />}
            <Link href={`/properties?location=${q}&listing_type=sale`} className="mb-3 flex justify-between rounded-[3px] border border-slate-300 bg-slate-100 px-4 py-3 text-sm font-semibold text-teal-800">See properties for sale in {p.name}<ChevronRight className="h-4 w-4" aria-hidden /></Link>
            <Link href={`/properties?location=${q}&listing_type=rent`} className="mb-4 flex justify-between rounded-[3px] border border-slate-300 bg-slate-100 px-4 py-3 text-sm font-semibold text-teal-800">See properties to rent in {p.name}<ChevronRight className="h-4 w-4" aria-hidden /></Link>
            {hpi && (
              <section id="prices" className={`${card} mb-4 scroll-mt-20`}>
                <h2 className="mb-1 text-base font-bold text-slate-900">House prices in {p.local_authority}</h2>
                <p className="text-2xl font-bold text-slate-900">£{price!.toLocaleString('en-GB')}</p>
                <p className="text-sm text-slate-600">Average price. Over the last 12 months it changed by <span className={`font-semibold ${pctClass(Number((hpi as any).change_12m))}`}>{pct(Number((hpi as any).change_12m))}</span>.</p>
                <p className="mt-2 text-xs text-slate-500">The council area, not {p.name} alone. HM Land Registry UK House Price Index.</p>
                <Link href={`/house-prices/${(hpi as any).slug}`} className="mt-2 inline-block text-sm font-semibold text-teal-800 hover:underline">Price history for {p.local_authority}</Link>
              </section>
            )}
            {ct && (
              <section className={`${card} mb-4`}>
                <h2 className="mb-2 text-base font-bold text-slate-900">Council tax, {ct.n}</h2>
                <div className="grid grid-cols-4 gap-1.5 text-xs">{ct.l.map((b, i) => <div key={b}><span className="block text-slate-500">{b}</span><span className="font-semibold text-slate-900">£{Math.round(ct.b[i]).toLocaleString('en-GB')}</span></div>)}</div>
                <p className="mt-2 text-xs text-slate-500">Yearly charge by band, {ct.p.replace('-', '/')}. Check a home&apos;s band with the council.</p>
              </section>
            )}
            {p.nearby.length > 0 && (
              <section className={`${card} mb-4`}>
                <h2 className="mb-2 text-base font-bold text-slate-900">Nearby places</h2>
                <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{p.nearby.map((n) => n.slug ? <Link key={n.name} href={`/place/${n.slug}`} className="text-teal-800 hover:underline">{n.name}</Link> : <span key={n.name} className="text-slate-600">{n.name}</span>)}</p>
              </section>
            )}
            <section className={card}>
              <h2 className="mb-2 text-base font-bold text-slate-900">Moving here</h2>
              <ul className="space-y-1.5 text-sm font-medium text-teal-800"><li><Link href={`/estate-agents?q=${q}`} className="hover:underline">Estate agents in {p.name}</Link></li><li><Link href={`/conveyancers?q=${q}`} className="hover:underline">Conveyancers in {p.name}</Link></li><li><Link href="/mortgage-brokers" className="hover:underline">Mortgage brokers</Link></li></ul>
            </section>
          </aside>
        </div>
        <p className="mt-6 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500">
          Sources: {p.sources.map((x, i) => <span key={x.url}>{i > 0 && ' · '}<a href={x.url} rel="noopener noreferrer" className="underline">{x.name}</a></span>)}. House prices contain HM Land Registry data © Crown copyright and database right, Open Government Licence v3.0. Council tax from CouncilData under CC BY 4.0. Area figures describe the council area, not a single street or home.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
