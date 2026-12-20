import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { gbp, sectorOf, type AreaSummary } from '@/lib/sold-utils';

/** "Sold prices near this home" teaser. Renders nothing until sold data exists for the postcode area. */
export async function SoldNearby({ postcode }: { postcode: string | null | undefined }) {
  const sector = sectorOf(postcode);
  if (!sector) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('sold_area_summary', { p_q: sector });
  const s = data as AreaSummary | null;
  if (!s || !s.count) return null;
  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">Sold prices near this home</h2>
      <p className="mt-1 text-sm text-slate-600">
        {s.count.toLocaleString()} homes sold around {sector}, with a median price of <span className="font-semibold text-slate-900">{gbp(s.median)}</span>.
      </p>
      <Link href={`/sold-prices?q=${encodeURIComponent(sector)}`} className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline">See what they sold for</Link>
    </section>
  );
}
