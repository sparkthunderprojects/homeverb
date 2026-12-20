import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { gbp } from '@/lib/sold-utils';
import { monthLabel, pct, pctClass } from '@/lib/hpi-utils';

/** "House prices in <town>" on a listing, when the town matches an HPI area. */
export async function AreaPriceBox({ town }: { town: string | null | undefined }) {
  if (!town) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from('hpi_latest').select('name,slug,average_price,change_12m,month').ilike('name', town.replace(/[%,()*\\]/g, ' ').trim()).in('level', ['local_authority', 'region', 'county']).limit(1);
  const a = data?.[0];
  if (!a) return null;
  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">House prices in {a.name}</h2>
      <p className="mt-1 text-sm text-slate-600">
        The average home in {a.name} cost <span className="font-semibold text-slate-900">{gbp(a.average_price)}</span> in {monthLabel(a.month)},{' '}
        <span className={`font-semibold ${pctClass(a.change_12m)}`}>{pct(a.change_12m)}</span> over 12 months.
      </p>
      <Link href={`/house-prices/${a.slug}`} className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline">See the price history</Link>
    </section>
  );
}
