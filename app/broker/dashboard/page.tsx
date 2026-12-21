export const runtime = 'edge';
import Link from 'next/link';
import { requireBroker, LEAD_STAGES, PURPOSES } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';

const gbp = (n: number | null) => (n == null ? '—' : `£${n.toLocaleString('en-GB')}`);
const ago = (s: string) => {
  const m = Math.max(1, Math.round((Date.now() - new Date(s).getTime()) / 60000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};

export default async function BrokerDashboard() {
  const { supabase, user, firm } = await requireBroker();
  const [{ data: leadRows }, { data: advisers }] = await Promise.all([
    supabase.from('mortgage_leads').select('id,name,purpose,property_price,deposit,stage,created_at,responded_at').eq('broker_id', firm.id).order('created_at', { ascending: false }).limit(500),
    supabase.from('broker_advisers').select('id').eq('broker_id', firm.id),
  ]);
  const leads: any[] = leadRows || [];
  const week = Date.now() - 7 * 86400000;
  const thisWeek = leads.filter((l) => new Date(l.created_at).getTime() > week).length;
  const open = leads.filter((l) => !['completed', 'lost'].includes(l.stage));
  const waiting = leads.filter((l) => l.stage === 'new').sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
  const responded = leads.filter((l) => l.responded_at);
  const medianMins = responded.length
    ? [...responded].map((l) => (+new Date(l.responded_at) - +new Date(l.created_at)) / 60000).sort((a, b) => a - b)[Math.floor(responded.length / 2)]
    : null;
  const completed = leads.filter((l) => l.stage === 'completed').length;
  const tile = (label: string, value: string | number, sub?: string) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{firm.name}</h1>
            <p className="text-sm text-slate-600">FRN {firm.frn}</p>
          </div>
          {firm.status === 'approved' && <Link href={`/brokers/${firm.slug}`} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50">View public profile</Link>}
        </div>

        {firm.status !== 'approved' && (
          <div className={`mt-5 rounded-xl border p-4 text-sm ${firm.status === 'pending' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-red-200 bg-red-50 text-red-800'}`}>
            {firm.status === 'pending' && <>Your firm is waiting for approval. We check your FRN against the FCA Register. Until then your profile is hidden and buyers cannot send you enquiries. Complete your <Link href="/broker/profile" className="font-semibold underline">firm profile</Link> in the meantime.</>}
            {firm.status === 'rejected' && <>We could not approve this firm. Check the FRN on your <Link href="/broker/profile" className="font-semibold underline">firm profile</Link>, or contact us.</>}
            {firm.status === 'suspended' && <>This firm is currently suspended and hidden from buyers. Please contact us.</>}
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {tile('Enquiries this week', thisWeek)}
          {tile('Open leads', open.length)}
          {tile('Waiting for a reply', waiting.length, waiting.length ? `oldest ${ago(waiting[0].created_at)}` : 'all answered')}
          {tile('Median reply time', medianMins == null ? '—' : medianMins < 60 ? `${Math.round(medianMins)} min` : `${(medianMins / 60).toFixed(1)} hrs`)}
          {tile('Completed', completed, `${(advisers || []).length} adviser profile${(advisers || []).length === 1 ? '' : 's'}`)}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
            <h2 className="font-semibold text-slate-900">Needs a reply</h2>
            {waiting.length === 0 ? <p className="mt-3 text-sm text-slate-500">Nothing waiting. New enquiries from buyers appear here.</p> : (
              <ul className="mt-3 divide-y divide-slate-100">
                {waiting.slice(0, 8).map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span><span className="font-medium text-slate-900">{l.name}</span> <span className="text-slate-500">· {PURPOSES[l.purpose] || l.purpose} · {gbp(l.property_price)}</span></span>
                    <span className="shrink-0 text-xs text-slate-500">{ago(l.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/broker/leads" className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline">Open all leads</Link>
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Pipeline</h2>
            <ul className="mt-3 space-y-1.5 text-sm">
              {LEAD_STAGES.map((s) => (
                <li key={s.key} className="flex justify-between"><span className="text-slate-600">{s.label}</span><span className="font-semibold text-slate-900">{leads.filter((l) => l.stage === s.key).length}</span></li>
              ))}
            </ul>
          </section>
        </div>

        <p className="mt-6 text-xs text-slate-500">Buyers choose which broker to contact and agree to share their details with that firm only. Homeverb does not sell or auto-assign leads.</p>
      </main>
    </div>
  );
}
