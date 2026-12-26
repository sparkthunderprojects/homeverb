export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ValuationList, type ValuationRow } from '@/components/dashboard/valuation-list';

export default async function ValuationsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data }, { data: pp }] = await Promise.all([
    supabase.from('valuation_requests').select('*').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(200),
    supabase.from('agent_profiles').select('id, full_name').eq('agency_id', au.agent_id),
  ]);
  const names = new Map((pp || []).map((p: any) => [p.id, p.full_name]));
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Valuation requests</h1>
        <p className="mb-6 text-sm text-slate-500">Owners who asked your agency for a valuation from your Homeverb page. Reply quickly: these are your next instructions.</p>
        <ValuationList rows={((data || []) as any[]).map((r) => ({ ...r, assignedTo: names.get(r.profile_id) || null })) as ValuationRow[]} />
      </main>
    </div>
  );
}
