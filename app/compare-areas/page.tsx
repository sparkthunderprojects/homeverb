export const runtime = 'edge';
import type { Metadata } from 'next';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { LineChart } from '@/components/hpi/line-chart';
import { gbp } from '@/lib/sold-utils';
import { HPI_ATTRIBUTION, monthLabel, pct, pctClass } from '@/lib/hpi-utils';

export const metadata: Metadata = { title: 'Compare house prices between two areas | Homeverb', description: 'Put two areas side by side: average price, yearly and five-year change, sales and prices by property type.' };

export default async function ComparePage({ searchParams }: { searchParams: { a?: string; b?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: areas } = await supabase.from('hpi_areas').select('slug,name,level').order('name').limit(1000);
  const list = (areas || []) as { slug: string; name: string; level: string }[];
  const slugs = [searchParams.a, searchParams.b].filter(Boolean) as string[];
  const { data: latest } = slugs.length === 2 ? await supabase.from('hpi_latest').select('*').in('slug', slugs) : { data: [] as any[] };
  const A = (latest || []).find((x: any) => x.slug === searchParams.a);
  const B = (latest || []).find((x: any) => x.slug === searchParams.b);

  let series: { label: string; color: string; points: { t: number; y: number }[] }[] = [];
  const five: Record<string, number | null> = {};
  if (A && B) {
    const from = new Date(); from.setUTCFullYear(from.getUTCFullYear() - 10);
    const { data: hist } = await supabase.from('hpi_monthly').select('area_code,month,average_price').in('area_code', [A.area_code ?? A.code, B.area_code ?? B.code]).gte('month', from.toISOString().slice(0, 10)).order('month', { ascending: true }).limit(2000);
    for (const [x, color] of [[A, '#0f766e'], [B, '#b45309']] as const) {
      const rows = ((hist || []) as any[]).filter((r) => r.area_code === (x.area_code ?? x.code) && r.average_price);
      series.push({ label: x.name, color, points: rows.map((r) => ({ t: new Date(r.month).getTime(), y: Number(r.average_price) })) });
      const last = rows[rows.length - 1];
      const target = new Date(last?.month || Date.now()); target.setUTCFullYear(target.getUTCFullYear() - 5);
      const old = rows.find((r) => new Date(r.month) >= target);
      five[x.slug] = last && old ? ((Number(last.average_price) / Number(old.average_price)) - 1) * 100 : null;
    }
  }

  const rows: [string, (x: any) => React.ReactNode][] = [
    ['Average price', (x) => <b>{gbp(x.average_price)}</b>],
    ['Change over 12 months', (x) => <b className={pctClass(x.change_12m)}>{pct(x.change_12m)}</b>],
    ['Change over 5 years', (x) => <b className={pctClass(five[x.slug])}>{five[x.slug] == null ? '—' : pct(five[x.slug])}</b>],
    ['Sales in the latest month', (x) => (x.sales_volume != null ? Number(x.sales_volume).toLocaleString() : '—')],
    ['Detached', (x) => gbp(x.detached_price)], ['Semi-detached', (x) => gbp(x.semi_detached_price)], ['Terraced', (x) => gbp(x.terraced_price)], ['Flat', (x) => gbp(x.flat_price)],
    ['First-time buyer average', (x) => gbp(x.ftb_price)],
  ];
  const sel = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900">Compare two areas</h1>
        <p className="mt-2 text-slate-600">Pick two places to compare average prices and how they have changed.</p>
        <form action="/compare-areas" className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          {(['a', 'b'] as const).map((k) => (
            <select key={k} name={k} defaultValue={searchParams[k] || ''} required className={sel} aria-label={`Area ${k.toUpperCase()}`}>
              <option value="">Choose area {k.toUpperCase()}</option>
              {list.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
            </select>
          ))}
          <button className="rounded-lg bg-[#124E50] px-5 py-2 text-sm font-semibold text-white">Compare</button>
        </form>
        {A && B && (
          <>
            <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-4 py-2"></th><th className="px-4 py-2 text-teal-700">{A.name}</th><th className="px-4 py-2 text-amber-700">{B.name}</th></tr></thead>
                <tbody className="divide-y divide-slate-100">{rows.map(([l, f]) => (<tr key={l}><td className="px-4 py-2 text-slate-600">{l}</td><td className="px-4 py-2">{f(A)}</td><td className="px-4 py-2">{f(B)}</td></tr>))}</tbody>
              </table>
            </div>
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4"><h2 className="mb-2 text-sm font-semibold text-slate-900">Average price, last 10 years</h2><LineChart series={series} height={280} /></div>
            <p className="mt-3 text-xs text-slate-500">Latest data: {monthLabel(A.month)}.</p>
          </>
        )}
        {slugs.length === 2 && (!A || !B) && <p className="mt-6 text-sm text-slate-600">We couldn&apos;t find one of those areas.</p>}
        <p className="mt-8 text-xs text-slate-400">{HPI_ATTRIBUTION}</p>
      </main>
      <PublicFooter />
    </div>
  );
}
