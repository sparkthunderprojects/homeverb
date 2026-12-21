export const runtime = 'edge';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { AdviserForm } from '@/components/broker/adviser-form';

export default async function NewAdviserPage() {
  const { user, firm } = await requireBroker();
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="mb-5 text-2xl font-bold tracking-tight text-slate-900">Add an adviser</h1>
        <AdviserForm brokerId={firm.id} />
      </main>
    </div>
  );
}
