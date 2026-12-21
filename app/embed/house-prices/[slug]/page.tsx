export const runtime = 'edge';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { gbp } from '@/lib/sold-utils';
import { monthLabel, pct, pctClass } from '@/lib/hpi-utils';

export const metadata = { robots: { index: false, follow: false } };

export default async function Embed({ params }: { params: { slug: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: a } = await supabase.from('hpi_latest').select('name,slug,average_price,change_12m,month,detached_price,semi_detached_price,terraced_price,flat_price').eq('slug', params.slug).maybeSingle();
  if (!a) notFound();
  const rows: [string, number | null][] = [['Detached', a.detached_price], ['Semi-detached', a.semi_detached_price], ['Terraced', a.terraced_price], ['Flat', a.flat_price]];
  return (
    <div className="min-h-screen bg-white p-4 font-sans text-slate-900">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Average house price · {a.name}</p>
      <p className="mt-1 text-3xl font-bold">{gbp(a.average_price)}</p>
      <p className="text-sm text-slate-600"><span className={`font-semibold ${pctClass(a.change_12m)}`}>{pct(a.change_12m)}</span> over 12 months · {monthLabel(a.month)}</p>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        {rows.filter(([, v]) => v != null).map(([l, v]) => (<div key={l} className="flex justify-between border-b border-slate-100 pb-1"><dt className="text-slate-600">{l}</dt><dd className="font-semibold">{gbp(v)}</dd></div>))}
      </dl>
      <p className="mt-3 text-[11px] leading-snug text-slate-500">
        <a href={`https://homeverb.pages.dev/house-prices/${a.slug}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal-700">More on Homeverb</a>. Contains HM Land Registry data © Crown copyright and database right, licensed under the OGL v3.0.
      </p>
    </div>
  );
}
