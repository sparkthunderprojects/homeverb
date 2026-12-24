export const runtime = 'edge';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { ListingBanner } from '@/components/broker/listing-banner';
import { BrokerCalendar } from '@/components/broker/broker-calendar';

export const metadata = { title: 'Calendar', robots: { index: false } };

export default async function BrokerCalendarPage() {
  const { supabase, user, firm } = await requireBroker();
  const { data: cases } = await supabase.from('broker_cases').select('id, client_name').eq('broker_id', firm.id).neq('stage', 'lost').order('client_name').limit(300);
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6">
        <ListingBanner firm={firm} />
        <h1 className="ag-display mb-3 text-3xl font-semibold text-slate-900">Calendar</h1>
        <BrokerCalendar brokerId={firm.id} firmName={firm.name} cases={(cases as any[]) || []} />
      </main>
    </div>
  );
}
