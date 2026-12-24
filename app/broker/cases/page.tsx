export const runtime = 'edge';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { ListingBanner } from '@/components/broker/listing-banner';
import { CasesBoard } from '@/components/broker/cases-board';

export const metadata = { title: 'Cases', robots: { index: false } };

export default async function CasesPage() {
  const { supabase, user, firm } = await requireBroker();
  const [{ data: cases }, { data: advisers }] = await Promise.all([
    supabase.from('broker_cases').select('*').eq('broker_id', firm.id).order('created_at', { ascending: false }).limit(500),
    supabase.from('broker_advisers').select('id, full_name').eq('broker_id', firm.id).order('full_name'),
  ]);
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
        <ListingBanner firm={firm} />
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Cases</h1>
        <CasesBoard brokerId={firm.id} cases={(cases as any[]) || []} advisers={(advisers as any[]) || []} />
      </main>
    </div>
  );
}
