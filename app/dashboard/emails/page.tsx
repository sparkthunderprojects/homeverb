export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { EmailSwitches } from '@/components/dashboard/email-switches';

export const metadata = { title: 'Emails', robots: { index: false } };

export default async function EmailsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: ag } = await supabase.from('agents').select('email, weekly_digest, viewing_reminders, viewing_feedback_ask').eq('id', au.agent_id).maybeSingle();
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="hv-msg mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Emails</h1>
        <p className="mt-1 mb-6 max-w-2xl text-sm text-slate-600">Automatic emails Homeverb can send for you. All are off until you switch them on. {ag?.email ? `Replies and the weekly summary go to ${ag.email}.` : 'Add an email address to your agency profile first so replies reach you.'}</p>
        <EmailSwitches initial={{ digest: !!ag?.weekly_digest, reminders: !!ag?.viewing_reminders, feedback: !!ag?.viewing_feedback_ask }} />
      </main>
    </div>
  );
}
