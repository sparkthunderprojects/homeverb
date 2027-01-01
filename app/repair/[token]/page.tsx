export const runtime = 'edge';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { RepairForm } from '@/components/report/repair-form';

export const metadata = { title: 'Report a repair', robots: { index: false, follow: false } };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ReportPage({ params }: { params: { token: string } }) {
  if (!UUID.test(params.token)) notFound();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.schema('traderverb').rpc('repair_link_info', { p_token: params.token });
  const info = (data as { label: string; agency: string }[] | null)?.[0];
  if (!info) notFound();
  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-3xl font-semibold text-slate-900">Report a repair</h1>
      <p className="mt-2 text-slate-700">{info.label}</p>
      <p className="mt-1 text-sm text-slate-600">This goes to {info.agency}. They decide what happens next and will contact you.</p>
      <p className="mt-4 rounded-[3px] border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">If you smell gas, call the National Gas Emergency Service on 0800 111 999. If there is a fire or someone is in danger, call 999. Do not use this form for emergencies.</p>
      <div className="mt-6"><RepairForm token={params.token} /></div>
    </main>
  );
}
