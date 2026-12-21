export const runtime = 'edge';
import { notFound } from 'next/navigation';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { AdviserForm } from '@/components/broker/adviser-form';

export default async function EditAdviserPage({ params }: { params: { id: string } }) {
  const { supabase, user, firm } = await requireBroker();
  const { data } = await supabase.from('broker_advisers').select('*').eq('id', params.id).eq('broker_id', firm.id).maybeSingle();
  if (!data) notFound();
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="mb-5 text-2xl font-bold tracking-tight text-slate-900">Edit {data.full_name}</h1>
        <AdviserForm brokerId={firm.id} adviser={data} />
      </main>
    </div>
  );
}
