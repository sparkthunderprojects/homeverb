export const runtime = 'edge';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { ListingBanner } from '@/components/broker/listing-banner';
import { RenewalsList } from '@/components/broker/renewals-list';

export const metadata = { title: 'Deal end dates', robots: { index: false } };

export default async function RenewalsPage() {
  const { supabase, user, firm } = await requireBroker();
  const { data } = await supabase.from('broker_cases').select('id, client_name, client_email, client_phone, lender, product_end_date').eq('broker_id', firm.id).eq('stage', 'completed').order('product_end_date', { ascending: true, nullsFirst: false }).limit(1000);
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <ListingBanner firm={firm} />
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Deal end dates</h1>
        <p className="mb-5 text-sm text-slate-500">Past clients whose fixed rate or product is ending. Contact them early and keep the remortgage.</p>
        <RenewalsList brokerId={firm.id} rows={(data as any[]) || []} />
      </main>
    </div>
  );
}
