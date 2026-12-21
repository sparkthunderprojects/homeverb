export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { LineChart } from '@/components/hpi/line-chart';
import { gbp } from '@/lib/sold-utils';
import { EmbedBox } from '@/components/hpi/embed-box';
import { BUYER_ROWS, HPI_ATTRIBUTION, LEVEL_LABEL, TYPE_ROWS, lastValue, monthLabel, pct, pctClass, type HpiRow } from '@/lib/hpi-utils';

const COLS = ['month', 'average_price', 'change_1m', 'change_12m', 'sales_volume',
  ...[...TYPE_ROWS.map((t) => t.key), ...BUYER_ROWS.map((t) => t.key)].flatMap((k) => [`${k}_price`, `${k}_change_12m`])].join(',');

async function loadArea(slug: string) {
  const supabase = await createSupabaseServerClient();
  const { data: area } = await supabase.from('hpi_areas').select('code,name,slug,level,parent_code').eq('slug', slug).maybeSingle();
  return { supabase, area: area as { code: string; name: string; slug: string; level: string; parent_code: string | null } | null };
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { area } = await loadArea(params.slug);
  if (!area) return { title: 'House prices | Homeverb' };
  return { title: `House prices in ${area.name} | Homeverb`, description: `Average house price in ${area.name}, 12-month change, prices by property type and price history back to 1995.` };
}

export default async function AreaPage({ params, searchParams }: { params: { slug: string }; searchParams: { range?: string } }) {
  const { supabase, area } = await loadArea(params.slug);
  if (!area) notFound();

  const range = ['1', '5', '10', 'all'].includes(searchParams.range || '') ? (searchParams.range as string) : '10';
  const [{ data: seriesData }, parentRes, kidsRes, engRes] = await Promise.all([
    supabase.from('hpi_monthly').select(COLS).eq('area_code', area.code).order('month', { ascending: true }).limit(1000),
    area.parent_code ? supabase.from('hpi_monthly').select('month,average_price,change_12m').eq('area_code', area.parent_code).order('month', { ascending: true }).limit(1000) : Promise.resolve({ data: null }),
    supabase.from('hpi_latest').select('name,slug,average_price,change_12m').eq('parent_code', area.code).order('average_price', { ascending: false }).limit(60),
    area.code !== 'E92000001' ? supabase.from('hpi_monthly').select('month,average_price,change_12m').eq('area_code', 'E92000001').order('month', { ascending: true }).limit(1000) : Promise.resolve({ data: null }),
  ]);
  const rows = ((seriesData || []) as unknown as HpiRow[]).filter((r) => r.average_price != null);
  if (rows.length === 0) notFound();
  const latest = rows[rows.length - 1];
  const cutoff = range === 'all' ? 0 : Date.UTC(new Date(latest.month + 'T00:00:00Z').getUTCFullYear() - Number(range), new Date(latest.month + 'T00:00:00Z').getUTCMonth(), 1);
  const toSeries = (label: string, color: string, src: any[] | null) => ({
    label, color,
    points: (src || []).filter((r) => r.average_price != null).map((r) => ({ t: Date.parse(r.month + 'T00:00:00Z'), y: Number(r.average_price) })).filter((p) => p.t >= cutoff),
  });
  const parentRows = (parentRes.data || []) as any[];
  const engRows = (engRes.data || []) as any[];
  const parentName = area.parent_code ? (await supabase.from('hpi_areas').select('name,slug').eq('code', area.parent_code).maybeSingle()).data : null;
  const chartSeries = [
    toSeries(area.name, '#0f766e', rows as any[]),
    ...(parentName && parentRows.length ? [toSeries(parentName.name, '#d9a41e', parentRows)] : []),
    ...(engRows.length && parentName?.name !== 'England' && area.code !== 'E92000001' && !['W92','S92','N92','K02','K03','K04'].some((p) => area.code.startsWith(p)) ? [toSeries('England', '#94a3b8', engRows)] : []),
  ];

  const sales = lastValue(rows, 'sales_volume');
  const fallbackNote = (m: string | null) => (m && m !== latest.month ? ` (${monthLabel(m)})` : '');
  const kids = (kidsRes.data || []) as any[];
  const engLatest = engRows.length ? engRows[engRows.length - 1] : null;
  const parentLatest = parentRows.length ? parentRows[parentRows.length - 1] : null;
  const rangeLink = (r: string, l: string) => (
    <Link key={r} href={`/house-prices/${area.slug}?range=${r}`} scroll={false} className={`rounded-full px-3 py-1 text-xs font-semibold ${range === r ? 'bg-[#124E50] text-white' : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-400'}`}>{l}</Link>
  );
  const metric = (key: string) => {
    const p = lastValue(rows, `${key}_price`);
    const c = lastValue(rows, `${key}_change_12m`);
    return { price: p, change: c };
  };

  const jsonLd = { '@context': 'https://schema.org', '@type': 'Dataset', name: `House prices in ${area.name}`, description: `Monthly average house prices for ${area.name}.`, license: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/', creator: { '@type': 'Organization', name: 'HM Land Registry' } };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <nav className="mb-3 text-sm text-slate-500"><Link href="/house-prices" className="font-medium text-teal-700 hover:underline">House prices</Link>{parentName && <> / <Link href={`/house-prices/${parentName.slug}`} className="hover:underline">{parentName.name}</Link></>} / <span className="text-slate-800">{area.name}</span></nav>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">House prices in {area.name}</h1>
        <p className="mt-1 text-sm text-slate-500">{LEVEL_LABEL[area.level]} · {monthLabel(latest.month)}</p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">Average price</p><p className="mt-1 text-2xl font-extrabold text-slate-900">{gbp(Number(latest.average_price))}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">Change in 12 months</p><p className={`mt-1 text-2xl font-extrabold ${pctClass(latest.change_12m as number)}`}>{pct(latest.change_12m as number)}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">Change in 1 month</p><p className={`mt-1 text-2xl font-extrabold ${pctClass(latest.change_1m as number)}`}>{pct(latest.change_1m as number)}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">Sales{sales.month ? ` in ${monthLabel(sales.month)}` : ''}</p><p className="mt-1 text-2xl font-extrabold text-slate-900">{sales.value != null ? sales.value.toLocaleString() : '—'}</p></div>
        </div>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">Average price over time</h2>
            <div className="flex gap-1.5">{rangeLink('1', '1 year')}{rangeLink('5', '5 years')}{rangeLink('10', '10 years')}{rangeLink('all', 'All')}</div>
          </div>
          <LineChart series={chartSeries} />
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-slate-900">By property type</h2>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500"><th className="py-2 font-semibold">Type</th><th className="py-2 text-right font-semibold">Average</th><th className="py-2 text-right font-semibold">12 months</th></tr></thead>
              <tbody>
                {TYPE_ROWS.map((t) => { const m = metric(t.key); return (
                  <tr key={t.key} className="border-b border-slate-100 last:border-0"><td className="py-2.5 text-slate-700">{t.label}</td><td className="py-2.5 text-right font-bold text-slate-900">{m.price.value != null ? gbp(m.price.value) : '—'}<span className="text-[10px] font-normal text-slate-400">{fallbackNote(m.price.month)}</span></td><td className={`py-2.5 text-right font-semibold ${pctClass(m.change.value)}`}>{pct(m.change.value)}</td></tr>
                ); })}
              </tbody>
            </table>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-slate-900">By buyer and property</h2>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500"><th className="py-2 font-semibold">Group</th><th className="py-2 text-right font-semibold">Average</th><th className="py-2 text-right font-semibold">12 months</th></tr></thead>
              <tbody>
                {BUYER_ROWS.map((t) => { const m = metric(t.key); if (m.price.value == null) return null; return (
                  <tr key={t.key} className="border-b border-slate-100 last:border-0"><td className="py-2.5 text-slate-700">{t.label}</td><td className="py-2.5 text-right font-bold text-slate-900">{gbp(m.price.value)}<span className="text-[10px] font-normal text-slate-400">{fallbackNote(m.price.month)}</span></td><td className={`py-2.5 text-right font-semibold ${pctClass(m.change.value)}`}>{pct(m.change.value)}</td></tr>
                ); })}
              </tbody>
            </table>
          </section>
        </div>

        {(parentLatest || engLatest) && (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-slate-900">How {area.name} compares</h2>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500"><th className="py-2 font-semibold">Area</th><th className="py-2 text-right font-semibold">Average price</th><th className="py-2 text-right font-semibold">12 months</th></tr></thead>
              <tbody>
                <tr className="border-b border-slate-100"><td className="py-2.5 font-semibold text-slate-900">{area.name}</td><td className="py-2.5 text-right font-bold">{gbp(Number(latest.average_price))}</td><td className={`py-2.5 text-right font-semibold ${pctClass(latest.change_12m as number)}`}>{pct(latest.change_12m as number)}</td></tr>
                {parentName && parentLatest && <tr className="border-b border-slate-100"><td className="py-2.5 text-slate-700"><Link href={`/house-prices/${parentName.slug}`} className="hover:text-teal-700">{parentName.name}</Link></td><td className="py-2.5 text-right">{gbp(Number(parentLatest.average_price))}</td><td className={`py-2.5 text-right font-semibold ${pctClass(parentLatest.change_12m)}`}>{pct(parentLatest.change_12m)}</td></tr>}
                {engLatest && parentName?.name !== 'England' && area.code !== 'E92000001' && area.parent_code?.startsWith('E') && <tr><td className="py-2.5 text-slate-700"><Link href="/house-prices/england" className="hover:text-teal-700">England</Link></td><td className="py-2.5 text-right">{gbp(Number(engLatest.average_price))}</td><td className={`py-2.5 text-right font-semibold ${pctClass(engLatest.change_12m)}`}>{pct(engLatest.change_12m)}</td></tr>}
              </tbody>
            </table>
          </section>
        )}

        {kids.length > 0 && (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-slate-900">Areas in {area.name}</h2>
            <ul className="mt-2 grid gap-x-8 sm:grid-cols-2">
              {kids.map((k) => (
                <li key={k.slug}><Link href={`/house-prices/${k.slug}`} className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 text-sm hover:text-teal-700"><span className="truncate font-medium text-slate-800">{k.name}</span><span className="shrink-0"><span className="font-semibold text-slate-900">{gbp(k.average_price)}</span> <span className={`text-xs font-semibold ${pctClass(k.change_12m)}`}>{pct(k.change_12m)}</span></span></Link></li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <Link href={`/properties?location=${encodeURIComponent(area.name)}`} className="rounded-xl bg-[#124E50] p-4 text-center text-sm font-semibold text-white hover:opacity-90">Homes for sale in {area.name}</Link>
          <Link href={`/sold-prices?q=${encodeURIComponent(area.name)}`} className="rounded-xl border border-slate-200 bg-white p-4 text-center text-sm font-semibold text-slate-800 hover:border-teal-400">Sold prices in {area.name}</Link>
          <Link href={`/estate-agents?q=${encodeURIComponent(area.name)}`} className="rounded-xl border border-slate-200 bg-white p-4 text-center text-sm font-semibold text-slate-800 hover:border-teal-400">Estate agents in {area.name}</Link>
        </section>
        <EmbedBox slug={area.slug} name={area.name} />
        <p className="mt-8 text-xs text-slate-400">{HPI_ATTRIBUTION}</p>
      </main>
      <PublicFooter />
    </div>
  );
}
