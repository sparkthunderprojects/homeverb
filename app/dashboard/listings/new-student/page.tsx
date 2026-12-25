export const runtime = 'edge';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { StudentListingForm } from '@/components/student/student-listing-form';

export default async function NewStudentListingPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: agent } = await supabase.from('agents').select('student_lets, pbsa').eq('id', au.agent_id).maybeSingle();
  if (!agent?.student_lets) redirect('/dashboard/student');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Add a student listing</h1>
        <p className="mb-6 text-sm text-slate-600">Choose a whole home, individual rooms or student halls. We check the address first so the same home isn&apos;t listed twice. <Link href="/dashboard/student" className="font-medium text-teal-700 hover:underline">Student settings</Link></p>
        <StudentListingForm agencyId={au.agent_id} pbsaEnabled={!!agent.pbsa} />
      </main>
    </div>
  );
}
