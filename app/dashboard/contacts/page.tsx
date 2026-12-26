export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ContactsManager } from '@/components/dashboard/contacts-manager';

export const metadata = { title: 'Contacts', robots: { index: false } };

export default async function ContactsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Contacts</h1>
        <p className="mt-1 mb-6 max-w-2xl text-sm text-slate-600">Your vendors, landlords, buyers and tenants in one list, with notes. Only people in your agency can see it. Homeverb does not contact anyone on this list.</p>
        <ContactsManager agencyId={au.agent_id} />
      </main>
    </div>
  );
}
