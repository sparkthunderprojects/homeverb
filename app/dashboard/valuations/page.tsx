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
  const { data } = await supabase.from('valuation_requests').select('*').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(200);
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="font-serif text-3xl font-semibold text-slate-900">Valuation requests</h1>
        <p className="mb-6 text-sm text-slate-500">Owners who asked your agency for a valuation from your Homeverb page. Reply quickly: these are your next instructions.</p>
        <ValuationList rows={(data || []) as ValuationRow[]} />
      </main>
    </div>
  );
}
