export const runtime = 'edge';
import { requireBroker, fcaRegisterUrl } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { FirmForm } from '@/components/broker/firm-form';

export default async function BrokerProfilePage() {
  const { user, firm } = await requireBroker();
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Firm profile</h1>
        <p className="mb-5 mt-1 text-sm text-slate-600">
          Status: <strong className="capitalize">{firm.status}</strong>. Buyers see a link to your entry on the <a className="underline" href={fcaRegisterUrl(firm.frn)} target="_blank" rel="noopener noreferrer">FCA Register</a>.
        </p>
        <FirmForm firm={firm} />
      </main>
    </div>
  );
}
