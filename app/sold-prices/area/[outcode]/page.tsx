export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SellCta } from '@/components/sold/sell-cta';
import { SaleList, SOLD_ATTRIBUTION } from '@/components/sold/sale-list';
import { getOutcode, toSales } from '@/lib/sold-store';
import { gbp, titleCase } from '@/lib/sold-utils';

const streetSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const OUT = /^[A-Z]{1,2}[0-9][A-Z0-9]?$/;

export async function generateMetadata({ params }: { params: { outcode: string } }): Promise<Metadata> {
  const o = params.outcode.toUpperCase();
  return { title: `Sold house prices in ${o} | Homeverb`, description: `What homes in the ${o} postcode area have sold for: median prices by year, streets and the latest sales, from HM Land Registry.` };
}

export default async function OutcodePage({ params }: { params: { outcode: string } }) {
  const o = params.outcode.toUpperCase();
  if (!OUT.test(o)) notFound();
  const meta = await getOutcode(o);
  if (!meta) notFound();
  const years = Object.entries(meta.stats).map(([y, v]) => ({ y: Number(y), n: v[0], median: v[1] })).sort((a, b) => b.y - a.y).slice(0, 12);
  const streets = Object.keys(meta.streets).sort();
  const recent = toSales(meta.recent).slice(0, 20);
  const town = meta.towns?.[0]?.[0];

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900">Sold house prices in {o}{town ? `, ${titleCase(town)}` : ''}</h1>
        <p className="mt-2 text-slate-600">{meta.n.toLocaleString()} sales recorded since 1995 in the {o} postcode area. <Link href={`/area/${o}`} className="font-medium text-teal-700 hover:underline">{o} area guide: council tax, broadband, stations and schools</Link></p>

        <section className="mt-6">
          <h2 className="mb-2 text-lg font-bold text-slate-900">Median price by year</h2>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-4 py-2">Year</th><th className="px-4 py-2">Sales</th><th className="px-4 py-2 text-right">Median price</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{years.map((r) => (<tr key={r.y}><td className="px-4 py-2">{r.y}</td><td className="px-4 py-2">{r.n.toLocaleString()}</td><td className="px-4 py-2 text-right font-semibold">{gbp(r.median)}</td></tr>))}</tbody>
            </table>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="mb-2 text-lg font-bold text-slate-900">Postcode sectors</h2>
          <div className="flex flex-wrap gap-2">
            {Object.entries(meta.sectors).sort().map(([d, n]) => (<Link key={d} href={`/sold-prices?q=${encodeURIComponent(`${o} ${d}`)}`} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-teal-400">{o} {d} <span className="text-slate-400">· {n.toLocaleString()}</span></Link>))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="mb-2 text-lg font-bold text-slate-900">Latest sales</h2>
          <SaleList sales={recent} />
        </section>

        <section className="mt-8">
          <h2 className="mb-2 text-lg font-bold text-slate-900">Streets in {o}</h2>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
            {streets.slice(0, 300).map((s) => (<li key={s}><Link href={`/sold-prices/street/${o}/${streetSlug(s)}`} className="text-teal-700 hover:underline">{titleCase(s)}</Link></li>))}
          </ul>
        </section>
        <SellCta area={o} />
        <p className="mt-8 text-xs text-slate-500">{SOLD_ATTRIBUTION}</p>
      </main>
      <PublicFooter />
    </div>
  );
}
