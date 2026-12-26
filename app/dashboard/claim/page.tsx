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

  let waiting = 0;
  if (searchParams.agency && /^[0-9a-f-]{36}$/i.test(searchParams.agency)) {
    const { data: n } = await supabase.rpc('waiting_valuation_count', { p_directory: searchParams.agency });
    waiting = Number(n) || 0;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Find your agency</h1>
        <p className="mt-1 text-sm text-slate-600">Search for your estate agency. If it&apos;s here, claim it. If not, add it and start listing properties.</p>
        <p className="mt-2 text-sm text-slate-600">Listing a university&apos;s own accommodation? <Link href="/dashboard/university" className="font-medium text-teal-700 hover:underline">Claim your university.</Link></p>
        {waiting > 0 && <p className="mt-3 rounded-[3px] border border-slate-200 bg-white p-3 text-sm text-slate-700">{waiting} {waiting === 1 ? 'homeowner has' : 'homeowners have'} asked this branch for a valuation through Homeverb in the last 60 days. Once your claim is approved, you receive their details in Valuations.</p>}
        <ClaimAgency initialId={searchParams.agency} email={user.email || ''} confirmed={Boolean(user.email_confirmed_at)} />
      </main>
    </div>
  );
}
