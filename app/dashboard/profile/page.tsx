export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { AgencyProfileForm } from '@/components/dashboard/agency-profile-form';

export default async function AgencyProfilePage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: agent } = await supabase.from('agents').select('*').eq('id', au.agent_id).maybeSingle();
  if (!agent) redirect('/dashboard/claim');
  const { data: ps } = await supabase.from('properties').select('id, address_line_1, town').eq('agency_id', au.agent_id).in('status', ['available', 'under_offer']).order('created_at', { ascending: false }).limit(100);
  const listings = (ps || []).map((p: any) => ({ id: p.id as string, label: [p.address_line_1, p.town].filter(Boolean).join(', ') || 'Listing' }));
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[1100px] px-5 py-10 sm:px-8 lg:px-10">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Your agency profile</h1>
        <p className="mb-8 mt-2 max-w-2xl text-slate-600">This is the page buyers, sellers and landlords see when they look you up on Homeverb. A complete profile gets you more valuation requests.</p>
        <AgencyProfileForm agent={agent} listings={listings} />
      </main>
    </div>
  );
}
