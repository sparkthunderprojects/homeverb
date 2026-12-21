export const runtime = 'edge';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { LeadRows } from '@/components/broker/lead-rows';

export default async function BrokerLeadsPage() {
  const { supabase, user, firm } = await requireBroker();
  const [{ data: leads }, { data: advisers }] = await Promise.all([
    supabase.from('mortgage_leads').select('*').eq('broker_id', firm.id).order('created_at', { ascending: false }).limit(300),
    supabase.from('broker_advisers').select('id, full_name').eq('broker_id', firm.id).order('full_name'),
  ]);
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Leads</h1>
        <p className="mb-5 mt-1 text-sm text-slate-600">Every person here asked to hear from your firm and agreed to share their details with you. Reply quickly: reply time is shown on your public profile.</p>
        <LeadRows leads={leads || []} advisers={advisers || []} />
      </main>
    </div>
  );
}
