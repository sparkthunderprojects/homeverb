export const runtime = 'edge';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ClaimAgency } from '@/components/agents/claim-agency';

export default async function ClaimPage({ searchParams }: { searchParams: { agency?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: agentUser } = await supabase.from('agent_users').select('id').eq('id', user.id).maybeSingle();
  if (agentUser) redirect('/dashboard/listings');

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Find your agency</h1>
        <p className="mt-1 text-sm text-slate-600">Search for your estate agency. If it&apos;s here, claim it. If not, add it and start listing properties.</p>
        <p className="mt-2 text-sm text-slate-600">Listing a university&apos;s own accommodation? <Link href="/dashboard/university" className="font-medium text-teal-700 hover:underline">Claim your university.</Link></p>
        <ClaimAgency initialId={searchParams.agency} email={user.email || ''} confirmed={Boolean(user.email_confirmed_at)} />
      </main>
    </div>
  );
}
