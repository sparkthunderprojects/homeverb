export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ChatInbox } from '@/components/dashboard/chat-inbox';

export const metadata = { title: 'Live chat', robots: { index: false } };

export default async function ChatPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id, role, chat_name').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: ag }, { data: br }, { data: st }, { data: tp }] = await Promise.all([
    supabase.from('agents').select('name, logo_url').eq('id', au.agent_id).maybeSingle(),
    supabase.from('branches').select('id, name').eq('agency_id', au.agent_id).order('name'),
    supabase.from('chat_settings').select('enabled, hours_only, paused').eq('agency_id', au.agent_id).maybeSingle(),
    supabase.from('reply_templates').select('id, title, body').eq('agency_id', au.agent_id).order('title').limit(30),
  ]);
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="hv-msg mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        <ChatInbox
          userId={user.id}
          agencyId={au.agent_id}
          agencyName={ag?.name || 'Your agency'}
          isManager={['owner', 'manager'].includes(au.role)}
          branches={(br || []) as { id: string; name: string }[]}
          settings={st || { enabled: false, hours_only: true, paused: false }}
          templates={(tp || []) as { id: string; title: string; body: string }[]}
          chatName={au.chat_name || ''}
        />
      </main>
    </div>
  );
}
