export const runtime = 'edge';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ClaimUniversity } from '@/components/student/claim-university';

export default async function UniversityClaimPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('id').eq('id', user.id).maybeSingle();
  if (au) redirect('/dashboard/student');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">List your university’s accommodation</h1>
        <p className="mt-1 text-sm text-slate-600">Find your university, claim it and we will review the request. Once approved you can list halls and rooms, receive student enquiries and have your own page showing your accommodation first. Not a university? <Link href="/dashboard/claim" className="font-medium text-teal-700 hover:underline">Find your agency instead.</Link></p>
        <ClaimUniversity email={user.email || ''} confirmed={Boolean(user.email_confirmed_at)} />
      </main>
    </div>
  );
}
