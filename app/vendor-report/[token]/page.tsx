export const runtime = 'edge';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { VendorReport, type VendorReportData } from '@/components/report/vendor-report';
import { VendorNotes } from '@/components/report/vendor-notes';
import { VendorOffers } from '@/components/report/vendor-offers';
import { VendorLettings } from '@/components/report/vendor-lettings';
import { PrintButton } from '@/components/report/print-button';

export const metadata: Metadata = { title: 'Marketing report', robots: { index: false, follow: false } };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function VendorReportPage({ params, searchParams }: { params: { token: string }; searchParams: { days?: string } }) {
  if (!UUID.test(params.token)) notFound();
  const days = [7, 30, 90].includes(Number(searchParams.days)) ? Number(searchParams.days) : 30;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('vendor_report_by_token', { p_token: params.token, p_days: days });
  const { data: notes } = await supabase.rpc('vendor_updates_by_token', { p_token: params.token });
  const { data: offers } = await supabase.rpc('vendor_offers_by_token', { p_token: params.token });
  const { data: lettings } = await supabase.rpc('vendor_lettings_by_token', { p_token: params.token });
  if (!data) notFound();
  return (
    <div className="min-h-screen bg-slate-100 py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-3 flex max-w-3xl justify-end gap-2 px-4 print:hidden">
        {[7, 30, 90].map((d) => <a key={d} href={`?days=${d}`} className={`rounded-lg border px-3 py-2 text-sm ${d === days ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-700'}`}>{d} days</a>)}
        <PrintButton />
      </div>
      <VendorReport r={data as VendorReportData}><VendorNotes notes={(notes as any[]) || []} /><VendorOffers offers={(offers as any[]) || []} /><VendorLettings data={lettings as any} /></VendorReport>
    </div>
  );
}
