import Link from 'next/link';
import { getOutcode, summarise, toSales } from '@/lib/sold-store';
import { formatMoney } from '@/lib/property-utils';
import { OUTCODE_RE } from '@/lib/agency-profile';

/** What homes recently sold for in the postcode areas an agency covers, from HM Land Registry data. */
export async function AreaMarket({ areas }: { areas: string[] }) {
  const codes = Array.from(new Set(areas.map((a) => a.toUpperCase().replace(/\s+/g, '')).filter((a) => OUTCODE_RE.test(a)))).slice(0, 3);
  if (codes.length === 0) return null;
  const rows = (await Promise.all(codes.map(async (o) => {
    const meta = await getOutcode(o);
    if (!meta || !meta.recent?.length) return null;
    const s = summarise(toSales(meta.recent));
    return s.median ? { o, median: s.median, count: s.count, latest: s.latest } : null;
  }))).filter(Boolean) as { o: string; median: number; count: number; latest: string | null }[];
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby="market-h">
      <h2 id="market-h" className="text-2xl font-bold tracking-tight text-slate-900">What homes have sold for nearby</h2>
      <p className="mt-1 text-sm text-slate-500">Median price of the most recent sales recorded by HM Land Registry in each area this agency covers.</p>
      <ul className="mt-3 grid divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {rows.map((r) => (
          <li key={r.o} className="py-4 sm:px-5 sm:first:pl-0">
            <p className="text-3xl font-bold text-slate-900">{formatMoney(r.median)}</p>
            <p className="text-sm text-slate-600">{r.o}, from the latest {r.count} sales{r.latest ? ` (to ${new Date(r.latest).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })})` : ''}</p>
            <Link href={`/sold-prices/area/${r.o}`} className="text-sm font-semibold text-teal-800 underline underline-offset-4">All sold prices in {r.o}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
