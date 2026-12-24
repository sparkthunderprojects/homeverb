export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { CommercialListingForm } from '@/components/commercial/commercial-listing-form';

export default async function NewCommercialListingPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: profiles } = await supabase.from('agent_profiles').select('id, full_name').eq('agency_id', au.agent_id).order('full_name');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Add a commercial listing</h1>
        <p className="mb-6 text-sm text-slate-600">Use, size, price or rent, and address are all you need. Everything else is optional. We check the address first so the same property isn&apos;t listed twice.</p>
        <CommercialListingForm agencyId={au.agent_id} profiles={profiles || []} />
      </main>
    </div>
  );
}
