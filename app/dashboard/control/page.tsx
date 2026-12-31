export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ControlPanel } from '@/components/dashboard/control-panel';

export const metadata = { title: 'Control panel', robots: { index: false } };

export default async function ControlPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const id = au.agent_id;
  const today = new Date().toISOString().slice(0, 10);
  const head = (t: string) => supabase.from(t).select('id', { count: 'exact', head: true }).eq('agency_id', id);
  const [{ data: a }, { count: waiting }, { count: vals }, { count: vreq }, { count: offs }, { count: tasksDue }, { count: homes }, { count: branches }, { data: feeds }] = await Promise.all([
    supabase.from('agents').select('name, logo_url').eq('id', id).maybeSingle(),
    head('enquiries').is('responded_at', null),
    head('valuation_requests').eq('status', 'new'),
    head('viewings').eq('status', 'requested'),
    head('offers').eq('status', 'new'),
    head('agent_tasks').is('done_at', null).not('due_date', 'is', null).lte('due_date', today),
    head('properties').in('status', ['available', 'under_offer', 'sstc', 'let_agreed']),
    head('branches'),
    supabase.from('blm_feeds').select('connection_status').eq('agency_id', id).limit(1),
  ]);
  const feed = (feeds || [])[0]?.connection_status;
  const summary = [branches ? `${branches} branch${branches === 1 ? '' : 'es'}` : null, feed === 'connected' ? 'Feed connected' : feed ? 'Feed not connected' : 'No feed yet', `${homes || 0} live homes`].filter(Boolean).join(' · ');
  const badges: Record<string, number> = { '/dashboard/enquiries': waiting || 0, '/dashboard/valuations': vals || 0, '/dashboard/viewings': vreq || 0, '/dashboard/offers': offs || 0, '/dashboard/tasks': tasksDue || 0 };
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ControlPanel agencyName={a?.name || 'Your agency'} logoUrl={a?.logo_url || null} summary={summary} badges={badges} />
      </main>
    </div>
  );
}
