export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowDownRight, ArrowUpRight, Search } from 'lucide-react';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { gbp } from '@/lib/sold-utils';
import { lookupOutcode, lookupPostcodeWithFallback } from '@/lib/postcodes';
import { HPI_ATTRIBUTION, LEVEL_LABEL, monthLabel, pct, pctClass } from '@/lib/hpi-utils';

export const metadata: Metadata = {
  title: 'House prices by area | Homeverb',
  description: 'Average UK house prices by country, region and local authority, with 12-month change and price trends back to 1995.',
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';
const POSTCODE = /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*(\d[A-Za-z]{2})?$/;

async function areaFromPostcode(q: string): Promise<{ code?: string; name?: string } | null> {
  try {
    const compact = q.replace(/\s+/g, '');
    if (compact.length > 4) {
      const h = await lookupPostcodeWithFallback(compact);
      return h ? { code: h.laCode || undefined, name: h.laName || undefined } : null;
    }
    const o = await lookupOutcode(compact);
    if (o) return { name: o.laName || undefined };
    const r = await fetch(`https://api.postcodes.io/outcodes/${encodeURIComponent(compact)}`);
    if (!r.ok) return null;
    const j: any = await r.json();
    return { name: j.result?.admin_district?.[0] };
  } catch {
    return null;
  }
}

export default async function HousePricesPage({ searchParams }: { searchParams: { [k: string]: string | string[] | undefined } }) {
  const q = one(searchParams.q).replace(/[%,()*\\]/g, ' ').trim().slice(0, 60);
  const supabase = createPublicClient();

  if (q) {
    let matches: any[] = [];
    if (POSTCODE.test(q)) {
      const a = await areaFromPostcode(q);
      if (a?.code) {
        const { data } = await supabase.from('hpi_areas').select('slug').eq('code', a.code).maybeSingle();
        if (data) redirect(`/house-prices/${data.slug}`);
      }
      if (a?.name) {
        const { data } = await supabase.from('hpi_latest').select('slug').ilike('name', a.name).limit(1);
        if (data?.[0]) redirect(`/house-prices/${data[0].slug}`);
      }
    }
    const { data } = await supabase.from('hpi_latest').select('name,slug,level,average_price,change_12m,month').ilike('name', `%${q}%`).order('name').limit(50);
    matches = data || [];
    if (matches.length === 1) redirect(`/house-prices/${matches[0].slug}`);
    return (
      <div className="min-h-screen bg-slate-50">
        <PublicNav />
        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <h1 className="text-2xl font-bold text-slate-900">House prices matching “{q}”</h1>
          <SearchBox q={q} />
          {matches.length === 0 ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="font-medium text-slate-900">No areas found</p>
              <p className="mt-1 text-sm text-slate-500">Try a council area (like Leeds), a region, or a postcode.</p>
              <Link href="/house-prices" className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline">Browse all areas</Link>
            </div>
          ) : (
            <ul className="mt-6 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {matches.map((m) => (
                <li key={m.slug}>
                  <Link href={`/house-prices/${m.slug}`} className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50">
                    <div><p className="font-semibold text-slate-900">{m.name}</p><p className="text-xs text-slate-500">{LEVEL_LABEL[m.level]}</p></div>
                    <div className="text-right"><p className="font-bold text-slate-900">{gbp(m.average_price)}</p><p className={`text-xs font-semibold ${pctClass(m.change_12m)}`}>{pct(m.change_12m)} in 12 months</p></div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </main>
        <PublicFooter />
      </div>
    );
  }

  const [{ data: countries }, { data: regions }, { data: las }] = await Promise.all([
    supabase.from('hpi_latest').select('name,slug,average_price,change_12m,month').in('code', ['K02000001', 'E92000001', 'S92000003', 'W92000004', 'N92000002']),
    supabase.from('hpi_latest').select('name,slug,average_price,change_12m').eq('level', 'region').order('average_price', { ascending: false }),
    supabase.from('hpi_latest').select('name,slug,average_price,change_12m').eq('level', 'local_authority').not('change_12m', 'is', null),
  ]);
  const order = ['United Kingdom', 'England', 'Scotland', 'Wales', 'Northern Ireland'];
  const top = (countries || []).sort((a: any, b: any) => order.indexOf(a.name) - order.indexOf(b.name));
  const asOf = top[0]?.month;
  const laList = (las || []) as any[];
  const risers = [...laList].sort((a, b) => b.change_12m - a.change_12m).slice(0, 8);
  const fallers = [...laList].sort((a, b) => a.change_12m - b.change_12m).slice(0, 8);
  const dearest = [...laList].sort((a, b) => b.average_price - a.average_price).slice(0, 8);

  const Row = ({ r }: { r: any }) => (
    <li><Link href={`/house-prices/${r.slug}`} className="flex items-center justify-between gap-3 py-2 text-sm hover:text-teal-700"><span className="truncate font-medium text-slate-800">{r.name}</span><span className="shrink-0 text-right"><span className="font-semibold text-slate-900">{gbp(r.average_price)}</span> <span className={`text-xs font-semibold ${pctClass(r.change_12m)}`}>{pct(r.change_12m)}</span></span></Link></li>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <section aria-label="Search house prices" className="relative flex min-h-[400px] items-center justify-center overflow-hidden bg-[#124E50] bg-cover bg-center px-4 py-14 text-center text-white" style={{ backgroundImage: "url('/home-hero.webp')" }}>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d3a3c]/75 via-[#0d3a3c]/70 to-[#0d3a3c]/85" aria-hidden />
        <div className="relative z-10 w-full max-w-3xl">
          <h1 className="text-4xl font-extrabold tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-5xl">House prices by area</h1>
          <p className="mx-auto mt-3 max-w-xl text-lg text-white sm:text-xl">See what homes cost and how prices are changing, in {asOf ? monthLabel(asOf) : 'every area'}.</p>
          <div className="mt-7 text-left"><SearchBox q="" dark /></div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {top.map((c: any) => (
            <Link key={c.slug} href={`/house-prices/${c.slug}`} className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-400 hover:shadow-sm">
              <p className="text-sm font-medium text-slate-500">{c.name}</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{gbp(c.average_price)}</p>
              <p className={`text-xs font-semibold ${pctClass(c.change_12m)}`}>{pct(c.change_12m)} in 12 months</p>
            </Link>
          ))}
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-slate-900">English regions</h2>
            <ul className="mt-2 divide-y divide-slate-100">{(regions || []).map((r: any) => <Row key={r.slug} r={r} />)}</ul>
          </section>
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="flex items-center gap-1.5 text-lg font-bold text-slate-900"><ArrowUpRight className="h-5 w-5 text-emerald-700" /> Biggest rises in 12 months</h2>
              <ul className="mt-2 divide-y divide-slate-100">{risers.map((r) => <Row key={r.slug} r={r} />)}</ul>
            </section>
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="flex items-center gap-1.5 text-lg font-bold text-slate-900"><ArrowDownRight className="h-5 w-5 text-red-600" /> Biggest falls in 12 months</h2>
              <ul className="mt-2 divide-y divide-slate-100">{fallers.map((r) => <Row key={r.slug} r={r} />)}</ul>
            </section>
          </div>
        </div>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold text-slate-900">Most expensive areas</h2>
          <ul className="mt-2 grid gap-x-8 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0">{dearest.map((r) => <Row key={r.slug} r={r} />)}</ul>
        </section>

        <p className="mt-8 text-xs text-slate-400">{HPI_ATTRIBUTION}</p>
      </main>
      <PublicFooter />
    </div>
  );
}

function SearchBox({ q, dark }: { q: string; dark?: boolean }) {
  return (
    <form action="/house-prices" className={`mt-4 flex max-w-2xl items-center overflow-hidden rounded-xl bg-white ${dark ? 'mx-auto shadow-xl' : 'border border-slate-200'}`}>
      <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" />
      <input name="q" defaultValue={q} placeholder="Town, council area or postcode, e.g. Leeds or LS25" aria-label="Search house prices" className="min-w-0 flex-1 px-3 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400" />
      <button className="bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700">Search</button>
    </form>
  );
}
