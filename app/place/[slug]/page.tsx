export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { PlaceDirectory } from '@/components/places/place-directory';
import { loadPlaceDirectory } from '@/lib/place-directory';
import { AffordabilityPanel, type AffordabilityData } from '@/components/places/affordability-panel';
import { createPublicClient } from '@/lib/supabase/public';
import { PLACE_COLS, paras, type PlaceProfile } from '@/lib/places-profile';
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

const card = 'rounded-[8px] border border-slate-200 bg-white';
function Block({ id, title, text, children }: { id: string; title: string; text: string; children?: React.ReactNode }) {
  const ps = paras(text);
  if (!ps.length && !children) return null;
  return (
    <section id={id} className="scroll-mt-20 pb-9">
      <h2 className="mb-3 text-[28px] font-bold tracking-tight text-slate-900">{title}</h2>
      <div className="max-w-[80ch] space-y-3 text-[17px] leading-[1.75] text-slate-700">{ps.map((t, i) => <p key={i}>{t}</p>)}</div>
      {children}
    </section>
  );
}
const Cards = ({ items, cols }: { items: { head: string; note?: string }[]; cols: string }) => (
  <div className={`mt-5 grid gap-3 ${cols}`}>{items.map((i) => <div key={i.head} className={`${card} px-4 py-3.5`}><div className="font-bold text-slate-900">{i.head}</div>{i.note ? <div className="mt-1 text-sm leading-relaxed text-slate-600">{i.note}</div> : null}</div>)}</div>
);

export default async function PlacePage({ params }: { params: { slug: string } }) {
  const p = await load(params.slug);
  if (!p) notFound();
  const sb = createPublicClient();
  const { data: hpi } = await sb.from('hpi_latest').select('code, name, slug, average_price, change_12m, month').eq('level', 'local_authority').eq('name', p.local_authority).maybeSingle();
  const council = hpi ? await json<Record<string, { n: string; p: string; l: string[]; b: number[] }>>(`${SITE_URL}/council-tax/index.json`) : null;
  const ct = hpi && council ? council[(hpi as any).code] : null;
  const afford = hpi ? await json<AffordabilityData>(`${SITE_URL}/affordability/${(hpi as any).code}.json`) : null;
  const dir = p.latitude && p.longitude ? await loadPlaceDirectory(Number(p.latitude), Number(p.longitude), p.name).catch(() => null) : null;
  const price = hpi ? Number((hpi as any).average_price) : null;
  const change = hpi ? Number((hpi as any).change_12m) : null;
  const q = encodeURIComponent(p.name);
  const s = p.sections;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Place', name: p.name, description: p.summary, url: `${SITE_URL}/place/${p.slug}`,
    ...(p.latitude && p.longitude ? { geo: { '@type': 'GeoCoordinates', latitude: p.latitude, longitude: p.longitude } } : {}),
    containedInPlace: { '@type': 'AdministrativeArea', name: p.county },
  };
  const facts = [...p.facts, ...(p.population?.figure ? [{ label: 'Population', value: `${p.population.figure} (${p.population.year}, ${p.population.geography})` }] : [])];
  const rail = p.facts.find((f) => /rail journey/i.test(f.label));
  const railMins = rail ? rail.value.match(/(\d+)\s*minutes?/i)?.[1] : null;
  const guide: [string, string, string][] = [['about', `About ${p.name}`, 'introduction'], ['history', 'History', 'history'], ['getting-around', 'Getting around', 'transport'], ['geography', 'Where it is', 'geography'], ['education', 'Schools and education', 'education'], ['things-to-see', 'Things to see', 'culture'], ['economy', 'Economy', 'economy'], ['amenities', 'Shops and local services', 'amenities'], ['living', `Living in ${p.name}`, 'living']].filter(([, , k]) => paras(s[k] || '').length) as [string, string, string][];
  const tabs: [string, string][] = [...(dir ? [['Local directory', 'directory'] as [string, string]] : []), ['About', 'about'], ['History', 'history'], ['Getting around', 'getting-around'], ['Schools', 'education'], ['Things to see', 'things-to-see'], ['Living here', 'living'], ['Prices', 'prices']];
  const stat = 'border-b border-slate-200 px-6 py-5 sm:border-b-0 sm:border-r last:border-r-0';
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />

      <header className="bg-[#0d3a3c] px-4 pb-24 pt-10 text-white sm:px-10">
        <nav className="text-[13px] text-teal-200" aria-label="Breadcrumb"><Link href="/place" className="hover:underline">Places</Link> / {p.county} / {p.name}</nav>
        <h1 className="mt-4 text-5xl font-extrabold leading-none tracking-tight sm:text-6xl">{p.name}</h1>
        {p.summary && <p className="mt-5 max-w-[640px] text-[19px] leading-relaxed text-slate-200">{p.summary}</p>}
        <div className="mt-7 flex flex-wrap gap-3">
          {dir && <a href="#directory" className="rounded-md bg-[#2dd4bf] px-5 py-3.5 text-[15px] font-bold text-[#06302f] hover:bg-teal-300">Explore the local directory</a>}
          <Link href={`/properties?location=${q}&listing_type=sale`} className="rounded-md border border-teal-500/60 px-5 py-3.5 text-[15px] font-semibold text-white hover:bg-white/10">Homes for sale in {p.name}</Link>
          <Link href={`/properties?location=${q}&listing_type=rent`} className="rounded-md border border-teal-500/60 px-5 py-3.5 text-[15px] font-semibold text-white hover:bg-white/10">Homes to rent</Link>
        </div>
      </header>

      <div className="-mt-14 px-4 sm:px-10">
        <div className="grid overflow-hidden rounded-[10px] border border-slate-200 bg-white shadow-[0_8px_24px_rgba(13,58,60,.10)] sm:grid-cols-2 lg:grid-cols-4">
          <div className={stat}><div className="text-[13px] text-slate-600">Average price, {p.local_authority}</div><div className="mt-1 text-3xl font-extrabold text-slate-900">{price ? `£${price.toLocaleString('en-GB')}` : 'Not available'}</div>{change != null && !Number.isNaN(change) && <div className={`mt-0.5 text-[13px] font-semibold ${pctClass(change)}`}>{pct(change)} in 12 months</div>}</div>
          <div className={stat}><div className="text-[13px] text-slate-600">Council tax Band D{ct ? `, ${ct.p.replace('-', '/')}` : ''}</div><div className="mt-1 text-3xl font-extrabold text-slate-900">{ct ? `£${Math.round(ct.b[3]).toLocaleString('en-GB')}` : 'Not available'}</div>{ct && <div className="mt-0.5 text-[13px] text-slate-600">Bands A to H: £{Math.round(ct.b[0]).toLocaleString('en-GB')} to £{Math.round(ct.b[7]).toLocaleString('en-GB')}</div>}</div>
          <div className={stat}><div className="text-[13px] text-slate-600">Rail to Manchester Piccadilly</div><div className="mt-1 text-3xl font-extrabold text-slate-900">{railMins ? `${railMins} min` : 'See getting around'}</div><div className="mt-0.5 text-[13px] text-slate-600">{railMins ? 'Typical journey, at time of writing' : ''}</div></div>
          <div className={stat}><div className="text-[13px] text-slate-600">Home price vs typical pay</div><div className="mt-1 text-3xl font-extrabold text-slate-900">{afford?.r != null ? `${afford.r.toFixed(1)}x` : 'Not available'}</div><div className="mt-0.5 text-[13px] text-slate-600">{afford?.rr != null && afford.cr != null ? `${afford.reg} ${afford.rr.toFixed(1)}x, England ${afford.cr.toFixed(1)}x` : ''}</div></div>
        </div>
      </div>

      <div className="mt-7 px-4 sm:px-10"><nav className="flex gap-1.5 overflow-x-auto border-b border-slate-300 text-sm font-semibold text-slate-600" aria-label="On this page">{tabs.map(([l, id], i) => <a key={id} href={`#${id}`} className={`whitespace-nowrap px-4 py-3 hover:text-teal-800 ${i === 0 ? 'border-b-[3px] border-[#0f5f62] text-slate-900' : ''}`}>{l}</a>)}</nav></div>

      {dir && (
        <section id="directory" className="mt-7 scroll-mt-20 border-y border-slate-200 bg-white px-4 py-11 sm:px-10">
          <p className="text-[13px] font-bold uppercase tracking-wider text-teal-800">Local directory</p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">What is around {p.name}</h2>
          <p className="mt-2 max-w-[640px] text-base text-slate-600">Agents, schools, doctors, places of worship and more, within about 3 miles of the centre. Pick a group to see the nearest, and where they are.</p>
          <PlaceDirectory cats={dir} name={p.name} center={[Number(p.latitude), Number(p.longitude)]} />
        </section>
      )}

      <div className="flex flex-col gap-12 px-4 pt-11 sm:px-10 lg:flex-row lg:items-start">
        <aside className="flex shrink-0 flex-col gap-4 lg:w-[280px]">
          <section className={`${card} px-[18px] pb-2 pt-[18px]`}>
            <h2 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-teal-800">At a glance</h2>
            <dl>{facts.map((f) => <div key={f.label} className="border-t border-slate-100 py-2.5"><dt className="text-xs text-slate-600">{f.label}</dt><dd className="mt-0.5 text-sm font-semibold text-slate-900">{f.value}</dd></div>)}</dl>
            {p.population?.source_url && <p className="pb-2 text-xs text-slate-600"><a href={p.population.source_url} rel="noopener noreferrer" className="underline">Population source</a></p>}
          </section>
          <nav className={`${card} flex flex-col gap-2 px-[18px] py-3.5 text-sm font-semibold text-teal-800`} aria-label="In this guide"><h2 className="text-xs font-bold uppercase tracking-wider text-teal-800">In this guide</h2>{guide.map(([id, t]) => <a key={id} href={`#${id}`} className="hover:underline">{t}</a>)}</nav>
        </aside>
        <div className="min-w-0 flex-1">
          {guide.map(([id, title, k]) => (
            <Block key={id} id={id} title={title} text={s[k]}>
              {k === 'transport' && p.lists.getting_around && <Cards cols="sm:grid-cols-3" items={p.lists.getting_around.map((i) => ({ head: i.mode, note: i.text }))} />}
              {k === 'culture' && p.lists.things_to_see && <Cards cols="sm:grid-cols-2" items={p.lists.things_to_see.map((i) => ({ head: i.name, note: i.note }))} />}
              {k === 'living' && p.lists.housing && <Cards cols="sm:grid-cols-2" items={p.lists.housing.map((i) => ({ head: i.name, note: i.note }))} />}
            </Block>
          ))}
        </div>
      </div>

      <section id="prices" className="scroll-mt-20 px-4 pt-2 sm:px-10">
        <div className="grid gap-5 lg:grid-cols-3">
          {hpi && (
            <div className={`${card} p-6`}>
              <h2 className="text-xl font-bold text-slate-900">House prices</h2>
              <p className="mt-2 text-4xl font-extrabold text-slate-900">£{price!.toLocaleString('en-GB')}</p>
              <p className="mt-1 text-sm text-slate-600">Average price in {p.local_authority}. Over the last 12 months it changed by <span className={`font-bold ${pctClass(change)}`}>{pct(change)}</span>.</p>
              <p className="mt-3 text-xs text-slate-600">The council area, not {p.name} alone. HM Land Registry UK House Price Index.</p>
              <Link href={`/house-prices/${(hpi as any).slug}`} className="mt-2 inline-block text-sm font-semibold text-teal-800 hover:underline">Price history for {p.local_authority}</Link>
            </div>
          )}
          {ct && (
            <div className={`${card} p-6`}>
              <h2 className="text-xl font-bold text-slate-900">Council tax, {ct.p.replace('-', '/')}</h2>
              <div className="mt-3 grid grid-cols-4 gap-x-2 gap-y-3 text-[13px]">{ct.l.map((b, i) => <div key={b}><span className="text-slate-600">{b}</span><div className="text-[15px] font-bold text-slate-900">£{Math.round(ct.b[i]).toLocaleString('en-GB')}</div></div>)}</div>
              <p className="mt-3 text-xs text-slate-600">Yearly charge by band, {ct.n}. Check a home&apos;s band with the council.</p>
            </div>
          )}
          {afford && <div className="lg:col-span-3"><AffordabilityPanel d={afford} place={p.name} /></div>}
        </div>
      </section>

      <div className="px-4 pt-8 sm:px-10">
        {p.nearby.length > 0 && (
          <>
            <h2 className="mb-2.5 text-sm font-bold text-slate-900">Nearby places</h2>
            <p className="flex flex-wrap gap-2 text-sm font-semibold">{p.nearby.map((n) => n.slug ? <Link key={n.name} href={`/place/${n.slug}`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-teal-800 hover:border-teal-600">{n.name}</Link> : <span key={n.name} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-slate-600">{n.name}</span>)}</p>
          </>
        )}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-xl bg-[#0d3a3c] px-9 py-8 text-white">
          <div><p className="text-2xl font-extrabold tracking-tight">Ready to look at homes in {p.name}?</p><p className="mt-1 text-[15px] text-teal-100">See what is for sale and to rent, or talk to a local agent.</p></div>
          <div className="flex flex-wrap gap-2.5 text-[15px]">
            <Link href={`/properties?location=${q}&listing_type=sale`} className="rounded-md bg-[#2dd4bf] px-5 py-3 font-bold text-[#06302f]">Homes for sale</Link>
            <Link href={`/properties?location=${q}&listing_type=rent`} className="rounded-md border border-teal-500/60 px-5 py-3 font-semibold">Homes to rent</Link>
            <Link href={`/estate-agents?q=${q}`} className="rounded-md border border-teal-500/60 px-5 py-3 font-semibold">Estate agents</Link>
            <Link href={`/conveyancers?q=${q}`} className="rounded-md border border-teal-500/60 px-5 py-3 font-semibold">Conveyancers</Link>
          </div>
        </div>
        <p className="mt-6 border-t border-slate-200 pb-10 pt-3 text-xs leading-relaxed text-slate-600">
          Sources: {p.sources.map((x, i) => <span key={x.url}>{i > 0 && ' · '}<a href={x.url} rel="noopener noreferrer" className="underline">{x.name}</a></span>)}. House prices contain HM Land Registry data © Crown copyright and database right, Open Government Licence v3.0. Council tax from CouncilData under CC BY 4.0. Gym details from The Gym Directory, built on Sport England Active Places data (CC BY 4.0, modified). Area figures describe the council area, not a single street or home. Homeverb does not rank or recommend estate agents or conveyancers.
        </p>
      </div>
      <PublicFooter />
    </div>
  );
}
