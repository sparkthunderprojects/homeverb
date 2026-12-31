export const runtime = 'edge';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicNav } from '@/components/layout/public-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { SellCta } from '@/components/sold/sell-cta';
import { StreetAlert } from '@/components/sold/street-alert';
import { SaleList, SOLD_ATTRIBUTION } from '@/components/sold/sale-list';
import { getOutcode, getSectorRaw, summarise, toSales } from '@/lib/sold-store';
import { gbp, titleCase } from '@/lib/sold-utils';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function load(outcode: string, street: string) {
  const o = outcode.toUpperCase();
  const meta = await getOutcode(o);
  if (!meta) return null;
  const name = Object.keys(meta.streets).find((s) => slug(s) === street);
  if (!name) return null;
  const digits = Array.from(new Set(String(meta.streets[name]).split('')));
  const files = await Promise.all(digits.map((d) => getSectorRaw(o, d)));
  const sales = files.flatMap((f) => (f ? toSales(f) : [])).filter((s) => s.street === name).sort((a, b) => (a.date < b.date ? 1 : -1));
  return { o, name, sales };
}

export async function generateMetadata({ params }: { params: { outcode: string; street: string } }): Promise<Metadata> {
  const r = await load(params.outcode, params.street);
  if (!r) return { title: 'Street not found | Homeverb' };
  return { title: `House prices on ${titleCase(r.name)}, ${r.o} | Homeverb`, description: `What homes on ${titleCase(r.name)} in ${r.o} have sold for, with sale dates and prices from HM Land Registry.` };
}

export default async function StreetPage({ params }: { params: { outcode: string; street: string } }) {
  const r = await load(params.outcode, params.street);
  if (!r || r.sales.length === 0) notFound();
  const s = summarise(r.sales);
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNav />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <p className="text-sm"><Link href={`/sold-prices/area/${r.o}`} className="font-medium text-teal-700 hover:underline">Sold prices in {r.o}</Link></p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">House prices on {titleCase(r.name)}, {r.o}</h1>
        <p className="mt-2 text-slate-600">{s.count.toLocaleString()} sales since 1995. Median price {gbp(s.median)}, from {gbp(s.min)} to {gbp(s.max)}.</p>
        <p className="mt-3 text-sm"><Link href={`/street/${r.o}/${params.street}`} className="font-medium text-teal-700 hover:underline">See everything about {titleCase(r.name)}: homes for sale, stations, schools and more</Link></p>
        <div className="mt-6"><SaleList sales={r.sales.slice(0, 100)} /></div>
        {r.sales.length > 100 && <p className="mt-3 text-sm text-slate-500">Showing the latest 100 of {r.sales.length.toLocaleString()} sales. <Link href={`/sold-prices?q=${encodeURIComponent(`${titleCase(r.name)} ${r.o}`)}`} className="font-medium text-teal-700 hover:underline">Search all of them</Link></p>}
        <StreetAlert street={titleCase(r.name)} outcode={r.o} />
        <SellCta area={`${titleCase(r.name)}, ${r.o}`} postcode={`${r.o} `} />
        <p className="mt-8 text-xs text-slate-500">{SOLD_ATTRIBUTION}</p>
      </main>
      <PublicFooter />
    </div>
  );
}
