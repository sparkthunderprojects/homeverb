import Link from 'next/link';
import { gbp, sectorOf } from '@/lib/sold-utils';
import { getSectorRaw, summarise, toSales } from '@/lib/sold-store';

/** "Sold prices near this home" teaser, from HM Land Registry data for the postcode sector. */
export async function SoldNearby({ postcode }: { postcode: string | null | undefined }) {
  const sector = sectorOf(postcode);
  if (!sector) return null;
  const [out, d] = sector.split(' ');
  const raw = await getSectorRaw(out, d);
  if (!raw || raw.length === 0) return null;
  const sales = toSales(raw);
  const latestYear = Number(sales[0].date.slice(0, 4));
  const recent = sales.filter((s) => Number(s.date.slice(0, 4)) >= latestYear - 2);
  const s = summarise(recent.length >= 5 ? recent : sales);
  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">Sold prices near this home</h2>
      <p className="mt-1 text-sm text-slate-600">
        {s.count.toLocaleString()} homes sold around {sector}{recent.length >= 5 ? ' in the last three years of records' : ''}, with a median price of <span className="font-semibold text-slate-900">{gbp(s.median)}</span>.
      </p>
      <Link href={`/sold-prices?q=${encodeURIComponent(sector)}`} className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline">See what they sold for</Link>
    </section>
  );
}
