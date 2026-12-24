export const runtime = 'edge';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { ListingBanner } from '@/components/broker/listing-banner';
import { AppointmentsList } from '@/components/broker/appointments-list';

export const metadata = { title: 'Appointments', robots: { index: false } };

export default async function AppointmentsPage() {
  const { supabase, user, firm } = await requireBroker();
  const from = new Date(Date.now() - 86400000).toISOString();
  const to = new Date(Date.now() + 60 * 86400000).toISOString();
  const [{ data: appts }, { data: cases }] = await Promise.all([
    supabase.from('broker_appointments').select('id,title,kind,starts_at,duration_minutes,notes,done_at,case_id').eq('broker_id', firm.id).gte('starts_at', from).lt('starts_at', to).order('starts_at').limit(300),
    supabase.from('broker_cases').select('id, client_name').eq('broker_id', firm.id).neq('stage', 'lost').order('client_name').limit(300),
  ]);
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <ListingBanner firm={firm} />
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Appointments</h1>
        <p className="mb-5 text-sm text-slate-500">The next 60 days.</p>
        <AppointmentsList brokerId={firm.id} appts={(appts as any[]) || []} cases={(cases as any[]) || []} />
      </main>
    </div>
  );
}
