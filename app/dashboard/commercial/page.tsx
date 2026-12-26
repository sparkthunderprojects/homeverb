export const runtime = 'edge';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { CommercialAgentForm } from '@/components/commercial/commercial-agent-form';

export default async function CommercialAgentPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data: agent } = await supabase.from('agents').select('id, commercial, commercial_uses, commercial_services, commercial_rics').eq('id', au.agent_id).maybeSingle();
  if (!agent) redirect('/dashboard/claim');
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Commercial agent profile</h1>
        <p className="mb-6 text-sm text-slate-600">Appear in the <Link href="/commercial/agents" target="_blank" className="font-medium text-teal-700 hover:underline">commercial agent search</Link> so businesses can find you by use, service and area. It is free and optional, and Homeverb does not rank agents.</p>
        <CommercialAgentForm agentId={agent.id} initial={{ commercial: !!agent.commercial, uses: agent.commercial_uses || [], services: agent.commercial_services || [], rics: !!agent.commercial_rics }} />
        <p className="mt-6 text-sm text-slate-600"><Link href="/dashboard/listings/new-commercial" className="font-medium text-teal-700 hover:underline">Add a commercial listing</Link></p>
      </main>
    </div>
  );
}
