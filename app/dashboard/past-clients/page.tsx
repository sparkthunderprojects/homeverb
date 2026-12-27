export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { PastClients } from '@/components/dashboard/past-clients';

export const metadata = { title: 'Past clients', robots: { index: false } };

export default async function PastClientsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const cutoff = new Date(Date.now() - 335 * 86400000).toISOString();
  const [{ data }, { data: ag }] = await Promise.all([
    supabase.from('agent_contacts').select('id, kind, name, email, phone, created_at, last_checked_in_at').eq('agency_id', au.agent_id).in('kind', ['vendor', 'landlord']).lt('created_at', cutoff).or(`last_checked_in_at.is.null,last_checked_in_at.lt.${cutoff}`).order('created_at').limit(300),
    supabase.from('agents').select('name').eq('id', au.agent_id).maybeSingle(),
  ]);
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Past clients</h1>
        <p className="mt-1 mb-5 max-w-2xl text-sm text-slate-600">Sellers and landlords from your Contacts who were added about a year ago or more and have not been checked in with this year. Email opens your own email app with a short message to edit. Press Done once you have been in touch and they leave the list for another year.</p>
        <PastClients rows={(data as any[]) || []} agencyName={ag?.name || ''} />
      </main>
    </div>
  );
}
