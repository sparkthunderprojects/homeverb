export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createPublicClient } from '@/lib/supabase/public';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { LineChart } from '@/components/hpi/line-chart';
import { getSectorRaw, parseQuery, pcSlug, toSales } from '@/lib/sold-store';
import { PROPERTY_TYPES, gbp, niceDate, soldAddress } from '@/lib/sold-utils';
import { HPI_ATTRIBUTION, monthLabel, pct } from '@/lib/hpi-utils';

export const metadata: Metadata = {
  title: "What's my home worth? Free price estimate | Homeverb",
  description: 'Find your address, see what it last sold for, and get an indicative value by tracking local house price growth since that sale.',
};

const IDX: Record<string, string> = { D: 'detached_index', S: 'semi_detached_index', T: 'terraced_index', F: 'flat_index' };

async function areaFor(pc: string) {
  try {
    const r = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(pcSlug(pc))}`, { next: { revalidate: 86400 } } as RequestInit);
    const j: any = await r.json();
    return { code: j.result?.codes?.admin_district as string | undefined, name: j.result?.admin_district as string | undefined };
  } catch { return { code: undefined, name: undefined }; }
}

export default async function HomeValuePage({ searchParams }: { searchParams: { pc?: string; a?: string } }) {
  const q = (searchParams.pc || '').trim();
  const parsed = q ? parseQuery(q) : null;
  const pcOk = parsed && parsed.kind === 'postcode' ? parsed : null;

  let sales: ReturnType<typeof toSales> = [];
  if (pcOk) {
    const raw = await getSectorRaw(pcOk.outcode, pcOk.sector);
    sales = raw ? toSales(raw).filter((s) => s.pc === pcOk.pc) : [];
  }
  const groups = new Map<string, typeof sales>();
  for (const s of sales) {
    const k = `${s.saon}|${s.paon}|${s.street}`;
    groups.set(k, [...(groups.get(k) || []), s]);
  }
  const chosen = searchParams.a ? groups.get(searchParams.a) : undefined;

  let est: null | { value: number; low: number; high: number; areaName: string; slug: string | null; factor: number; since: string; series: { t: number; y: number }[] } = null;
  if (pcOk && chosen) {
    const last = chosen[0];
    const supabase = createPublicClient();
    const area = await areaFor(pcOk.pc);
    let code = area.code, slug: string | null = null, areaName = area.name || '';
    if (code) {
      const { data } = await supabase.from('hpi_areas').select('code,name,slug').eq('code', code).maybeSingle();
      if (data) { slug = data.slug; areaName = data.name; } else code = undefined;
    }
    if (!code && area.name) {
      const { data } = await supabase.from('hpi_areas').select('code,name,slug').ilike('name', area.name).limit(1);
      if (data?.[0]) { code = data[0].code; slug = data[0].slug; areaName = data[0].name; }
    }
    if (code) {
      const col = IDX[last.type] || 'price_index';
      const { data: rows } = await supabase.from('hpi_monthly').select(`month,price_index,${col}`).eq('area_code', code).order('month', { ascending: true }).limit(1000);
      const r = (rows || []) as any[];
      const val = (row: any) => Number(row[col] ?? row.price_index);
      const then = r.find((x) => String(x.month).startsWith(last.date.slice(0, 7)));
      const now = r[r.length - 1];
      if (then && now && val(then) > 0 && val(now) > 0) {
        const factor = val(now) / val(then);
        const value = Math.round((last.price * factor) / 1000) * 1000;
        const base = val(then);
        est = {
          value, low: Math.round((value * 0.9) / 1000) * 1000, high: Math.round((value * 1.1) / 1000) * 1000, areaName, slug, factor, since: monthLabel(then.month),
          series: r.filter((x) => x.month >= then.month && val(x) > 0).map((x) => ({ t: new Date(x.month).getTime(), y: Math.round((last.price * val(x)) / base) })),
        };
      }
    }
  }

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600';
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">What&apos;s my home worth?</h1>
        <p className="mt-2 text-slate-600">Enter your postcode, pick your address and we&apos;ll take what it last sold for and move it in line with house prices in your area since then. It is a quick guide, not a valuation.</p>
        <form className="mt-6 flex gap-2" action="/home-value">
          <input name="pc" defaultValue={q} placeholder="Postcode, e.g. LS25 1AB" className={input} aria-label="Postcode" required />
          <button className="shrink-0 rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90">Find</button>
        </form>

        {q && !pcOk && <p className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">Please enter a full UK postcode, for example LS25 1AB.</p>}
        {pcOk && groups.size === 0 && <p className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">We have no recorded sales for {pcOk.pc}. Land Registry records start in 1995 and don&apos;t include homes that haven&apos;t sold since.</p>}

        {pcOk && groups.size > 0 && !chosen && (
          <div className="mt-6">
            <h2 className="mb-2 text-sm font-semibold text-slate-900">Choose your address in {pcOk.pc}</h2>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {Array.from(groups.entries()).sort((a, b) => soldAddress(a[1][0]).localeCompare(soldAddress(b[1][0]), 'en', { numeric: true })).map(([k, g]) => (
                <li key={k}><Link href={`/home-value?pc=${encodeURIComponent(pcOk.pc)}&a=${encodeURIComponent(k)}`} className="flex justify-between px-4 py-3 text-sm hover:bg-slate-50"><span className="font-medium text-slate-900">{soldAddress(g[0])}</span><span className="text-slate-500">Last sold {niceDate(g[0].date)}</span></Link></li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">Only addresses that have sold since 1995 appear here.</p>
          </div>
        )}

        {pcOk && chosen && (
          <div className="mt-6 space-y-5">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm font-semibold text-slate-900">{soldAddress(chosen[0])}, {pcOk.pc}</p>
              <p className="text-xs text-slate-500">{PROPERTY_TYPES[chosen[0].type] || 'Property'}</p>
              {est ? (
                <>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Indicative value today</p>
                  <p className="text-4xl font-bold text-slate-900">{gbp(est.value)}</p>
                  <p className="text-sm text-slate-600">Rough range {gbp(est.low)} to {gbp(est.high)}</p>
                  <p className="mt-3 text-sm text-slate-700">Last sold for <span className="font-semibold">{gbp(chosen[0].price)}</span> in {niceDate(chosen[0].date)}. Prices in {est.areaName} have changed by <span className="font-semibold">{pct((est.factor - 1) * 100)}</span> since {est.since}, for this type of home.</p>
                  <div className="mt-4"><LineChart series={[{ label: 'Indexed value', color: '#0f766e', points: est.series }]} height={220} /></div>
                </>
              ) : <p className="mt-4 text-sm text-slate-600">We couldn&apos;t match this postcode to local price data, so we can&apos;t index the last sale. The sale history is below.</p>}
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Sale history</h2>
              <ul className="mt-2 divide-y divide-slate-100 text-sm">{chosen.map((s, i) => (<li key={i} className="flex justify-between py-1.5"><span className="text-slate-600">{niceDate(s.date)}</span><span className="font-semibold">{gbp(s.price)}</span></li>))}</ul>
            </section>
            <section className="rounded-xl border border-teal-200 bg-teal-50 p-5 text-sm text-teal-900">
              <p className="font-semibold">Want a real valuation?</p>
              <p className="mt-1">This estimate can&apos;t see improvements, condition, extensions or the exact street. An estate agent can value the home properly, usually free.</p>
              <Link href="/valuation" className="mt-3 inline-block font-semibold text-teal-800 underline">Ask up to five local agents for a free valuation</Link>
              <Link href="/estate-agents" className="mt-3 ml-4 inline-block font-semibold text-teal-800 underline">Find local estate agents</Link>
            </section>
            <p className="text-xs leading-relaxed text-slate-500">The ±10% range is a simple allowance, not a statistical interval. {HPI_ATTRIBUTION}</p>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
