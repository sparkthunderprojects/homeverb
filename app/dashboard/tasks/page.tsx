export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { TasksManager } from '@/components/dashboard/tasks-manager';

export const metadata = { title: 'Tasks', robots: { index: false } };

export default async function TasksPage() {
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
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tasks</h1>
        <p className="mt-1 mb-5 text-sm text-slate-600">Things to do that are not appointments. Tasks with a date also show on the calendar.</p>
        <TasksManager agencyId={au.agent_id} people={(profiles || []).map((p: any) => ({ id: p.id, name: p.full_name }))} />
      </main>
    </div>
  );
}
