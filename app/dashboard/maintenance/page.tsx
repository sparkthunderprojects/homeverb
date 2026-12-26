export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { MaintenanceManager } from '@/components/dashboard/maintenance-manager';

export const metadata = { title: 'Maintenance jobs', robots: { index: false } };

export default async function MaintenancePage() {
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
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Maintenance jobs</h1>
        <p className="mt-1 mb-6 max-w-2xl text-sm text-slate-600">A simple record of repairs on the homes you manage: the issue, who is doing it, the cost and a note for the landlord. It does not take payments or contact contractors, and notes are not sent to anyone.</p>
        <MaintenanceManager agencyId={au.agent_id} props={props} />
      </main>
    </div>
  );
}
