export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { LettingsManager } from '@/components/dashboard/lettings-manager';

export const metadata = { title: 'Lettings dates', robots: { index: false } };

export default async function LettingsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: ps } = await supabase.from('properties').select('id, address_line_1, town, postcode').eq('agency_id', au.agent_id).eq('listing_type', 'rent').neq('status', 'withdrawn').order('address_line_1').limit(500);
  const props = (ps || []).map((p: any) => ({ id: p.id, label: [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ') }));
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Lettings dates</h1>
        <p className="mt-1 mb-6 max-w-2xl text-sm text-slate-600">Keep the dates that matter for each let in one place: safety records, EPCs, deposits and tenancy ends. This page only keeps the dates you add and shows what is overdue or coming up. It does not say what the law requires or when something must be renewed, so check the current rules with the official sources or your own adviser.</p>
        <LettingsManager agencyId={au.agent_id} props={props} />
      </main>
    </div>
  );
}
