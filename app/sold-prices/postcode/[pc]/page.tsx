export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SellCta } from '@/components/sold/sell-cta';
import { SoldFilters } from '@/components/sold/sold-filters';
import { SOLD_ATTRIBUTION } from '@/components/sold/sale-list';
import { PROPERTY_TYPES, gbp, niceDate, pctChange, soldAddress } from '@/lib/sold-utils';
import { addressHref } from '@/lib/sold-address';
import { getSectorRaw, pcFromSlug, summarise, toSales, type Sale } from '@/lib/sold-store';

export async function generateMetadata({ params }: { params: { pc: string } }): Promise<Metadata> {
  const pc = pcFromSlug(params.pc);
  return { title: pc ? `Sold house prices in ${pc} | Homeverb` : 'Sold house prices | Homeverb', description: pc ? `What homes in ${pc} have sold for, with the full sale history of each address.` : undefined };
}

export default async function PostcodePage({ params }: { params: { pc: string } }) {
  const pc = pcFromSlug(params.pc);
  if (!pc) notFound();
  const [out, inn] = pc.split(' ');
  const raw = await getSectorRaw(out, inn[0]);
  if (!raw) notFound();
  const all = toSales(raw).filter((s) => s.pc === pc);
  if (all.length === 0) notFound();

  const groups = new Map<string, Sale[]>();
  for (const s of all) {
    const k = `${s.saon}|${s.paon}|${s.street}`;
    (groups.get(k) || groups.set(k, []).get(k)!).push(s);
  }
  const props = Array.from(groups.values()).sort((a, b) => (a[0].street + a[0].paon).localeCompare(b[0].street + b[0].paon, 'en', { numeric: true }));
  const summary = summarise(all);

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <nav className="mb-3 text-sm text-slate-500"><Link href="/sold-prices" className="font-medium text-teal-700 hover:underline">Sold prices</Link> / <Link href={`/sold-prices?q=${out}`} className="hover:underline">{out}</Link> / <span className="text-slate-800">{pc}</span> · <Link href={`/postcode/${pc.replace(' ', '')}`} className="font-medium text-teal-700 hover:underline">Everything in {pc}</Link></nav>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sold house prices in {pc}</h1>
        <p className="mt-1 text-sm text-slate-500">{props.length} {props.length === 1 ? 'property' : 'properties'}, {all.length} sales. Median {gbp(summary.median)}.</p>
        <div className="my-5"><SoldFilters /></div>
        <ul className="space-y-3">
          {props.map((sales) => {
            const a = sales[0];
            return (
              <li key={`${a.saon}|${a.paon}|${a.street}`} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-semibold text-slate-900"><Link href={addressHref(a)} className="hover:text-teal-700 hover:underline">{soldAddress(a)}</Link></h2>
                  <p className="text-xs text-slate-500">{[PROPERTY_TYPES[a.type], a.tenure === 'F' ? 'Freehold' : a.tenure === 'L' ? 'Leasehold' : null].filter(Boolean).join(' · ')}</p>
                </div>
                <table className="mt-2 w-full text-sm">
                  <tbody>
                    {sales.map((s, i) => {
                      const ch = pctChange(s.price, s.prevPrice);
                      return (
                        <tr key={i} className="border-t border-slate-100 first:border-0">
                          <td className="py-1.5 text-slate-600">{niceDate(s.date)}{s.isNew ? ' · New build' : ''}</td>
                          <td className="py-1.5 text-right font-bold text-slate-900">{gbp(s.price)}</td>
                          <td className={`w-32 py-1.5 text-right text-xs font-semibold ${ch == null ? '' : ch >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{ch == null ? '' : `${ch >= 0 ? '+' : ''}${ch.toFixed(0)}%`}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </li>
            );
          })}
        </ul>
        <SellCta area={pc} postcode={pc} />
        <p className="mt-8 text-xs text-slate-400">{SOLD_ATTRIBUTION}</p>
      </main>
      <PublicFooter />
    </div>
  );
}
