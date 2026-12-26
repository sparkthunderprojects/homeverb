export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ApplicantsManager } from '@/components/dashboard/applicants-manager';

export const metadata = { title: 'Applicants', robots: { index: false } };

export default async function ApplicantsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Applicants</h1>
        <p className="mt-1 mb-6 max-w-2xl text-sm text-slate-600">Your own register of people looking to buy or rent. When you list a home that fits someone&apos;s price, bedrooms and areas, the listing page shows who to tell. Only your team sees this list. Homeverb does not contact anyone on it, and you should only keep and use people&apos;s details as they agreed.</p>
        <ApplicantsManager agencyId={au.agent_id} />
      </main>
    </div>
  );
}
