export const runtime = 'edge';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { StudentAgentForm } from '@/components/student/student-agent-form';

export default async function StudentAgentPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: agent } = await supabase.from('agents').select('id, student_lets, pbsa').eq('id', au.agent_id).maybeSingle();
  if (!agent) redirect('/dashboard/claim');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Student lets</h1>
        <p className="mb-6 text-sm text-slate-600">List student houses, individual rooms or purpose-built halls. Students search by university and see rent per person, per week. It is free and optional.</p>
        <StudentAgentForm agentId={agent.id} initial={{ student_lets: !!agent.student_lets, pbsa: !!agent.pbsa }} />
        {agent.student_lets && <p className="mt-6 text-sm"><Link href="/dashboard/listings/new-student" className="font-medium text-teal-700 hover:underline">Add a student listing</Link></p>}
      </main>
    </div>
  );
}
