export const runtime = 'edge';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { ListingBanner } from '@/components/broker/listing-banner';
import { ReferralInbox } from '@/components/broker/referral-inbox';

export const metadata = { title: 'Referrals from agents', robots: { index: false } };

export default async function ReferralsPage() {
  const { supabase, user, firm } = await requireBroker();
  const { data } = await supabase.from('broker_referrals').select('id, broker_id, property_label, buyer_name, buyer_email, buyer_phone, buyer_note, stage, created_at, consent_at').eq('broker_id', firm.id).order('created_at', { ascending: false }).limit(300);
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <ListingBanner firm={firm} />
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Referrals from agents</h1>
        <p className="mb-5 text-sm text-slate-500">Buyers an estate agent has introduced to you. The agent only ever sees the stage, never loan size, income, deposit or lender.</p>
        <ReferralInbox brokerId={firm.id} rows={(data as any[]) || []} />
      </main>
    </div>
  );
}
