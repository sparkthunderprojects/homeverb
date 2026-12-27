export const runtime = 'edge';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { VendorReport, type VendorReportData } from '@/components/report/vendor-report';
import { PrintButton } from '@/components/report/print-button';
import { CopyField } from '@/components/dashboard/copy-field';
import { SITE_URL } from '@/lib/site';
import { VendorUpdates } from '@/components/dashboard/vendor-updates';
import { VendorNotes } from '@/components/report/vendor-notes';
import { VendorOffers } from '@/components/report/vendor-offers';
import { SellerOffersPicker } from '@/components/dashboard/seller-offers-picker';
import { EmailSeller } from '@/components/dashboard/email-seller';

export default async function ReportPage({ params, searchParams }: { params: { id: string }; searchParams: { days?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: p } = await supabase.from('properties').select('id, title, town, postcode').eq('id', params.id).eq('agency_id', au.agent_id).maybeSingle();
  if (!p) notFound();
  const days = [7, 30, 90].includes(Number(searchParams.days)) ? Number(searchParams.days) : 30;
  const { data: token } = await supabase.rpc('get_report_token', { p_property: p.id });
  const { data } = token ? await supabase.rpc('vendor_report_by_token', { p_token: token, p_days: days }) : { data: null };
  const { data: notes } = token ? await supabase.rpc('vendor_updates_by_token', { p_token: token }) : { data: [] };
  const { data: offers } = token ? await supabase.rpc('vendor_offers_by_token', { p_token: token }) : { data: [] };
  const { data: allOffers } = await supabase.from('offers').select('id, created_at, amount, name, status, show_to_seller').eq('property_id', p.id).eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(50);
  if (!data) notFound();
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="print:hidden"><AgentNav userEmail={user.email || ''} /></div>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="mb-5 print:hidden">
          <Link href={`/dashboard/listings/${p.id}/edit`} className="text-sm text-teal-800 underline-offset-4 hover:underline">Back to the listing</Link>
          <h1 className="mt-2 ag-display text-3xl font-semibold text-slate-900">Vendor report</h1>
          <p className="mt-1 text-sm text-slate-600">A one-page summary for the seller. Send them the private link, or print it. The link shows only this listing&apos;s figures and is not listed anywhere.</p>
          <div className="mt-3 max-w-xl"><CopyField value={`${SITE_URL}/vendor-report/${token}`} /></div>
          <EmailSeller url={`${SITE_URL}/vendor-report/${token}`} address={[p.title, p.town, p.postcode].filter(Boolean).join(', ')} />
          <div className="mt-3 flex gap-2">
            {[7, 30, 90].map((d) => <Link key={d} href={`?days=${d}`} className={`rounded-[3px] border px-3 py-1.5 text-sm ${d === days ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-700'}`}>{d} days</Link>)}
            <PrintButton />
          </div>
        </div>
        <div className="border border-slate-200"><VendorReport r={data as VendorReportData}><VendorNotes notes={(notes as any[]) || []} /><VendorOffers offers={(offers as any[]) || []} /></VendorReport></div>
        <SellerOffersPicker offers={((allOffers as any[]) || []) as any} />
        <VendorUpdates propertyId={p.id} agencyId={au.agent_id} />
      </main>
    </div>
  );
}
