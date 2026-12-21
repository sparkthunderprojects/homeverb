export const runtime = 'edge';
import Link from 'next/link';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';

export default async function AdvisersPage() {
  const { supabase, user, firm } = await requireBroker();
  const { data } = await supabase.from('broker_advisers').select('id, full_name, job_title, photo_url, is_public').eq('broker_id', firm.id).order('full_name');
  const rows: any[] = data || [];
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Advisers</h1>
            <p className="mt-1 text-sm text-slate-600">Buyers prefer to speak to a named person. Add each adviser with a photo and a short bio.</p>
          </div>
          <Link href="/broker/advisers/new" className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white">Add adviser</Link>
        </div>
        {rows.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">No advisers yet.</p> : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {rows.map((a) => (
              <li key={a.id}>
                <Link href={`/broker/advisers/${a.id}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-500">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {a.photo_url ? <img src={a.photo_url} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-600">{a.full_name.slice(0, 1)}</span>}
                  <span><span className="block font-semibold text-slate-900">{a.full_name}</span><span className="block text-sm text-slate-500">{a.job_title || 'Adviser'}{a.is_public ? '' : ' · hidden'}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
