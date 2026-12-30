export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { SmsManager } from '@/components/dashboard/sms-manager';

export const metadata = { title: 'SMS credits', robots: { index: false } };

export default async function SmsPage({ searchParams }: { searchParams: { paid?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: bal }, { data: packs }, { data: msgs }, { data: led }] = await Promise.all([
    supabase.from('agency_sms').select('balance').eq('agency_id', au.agent_id).maybeSingle(),
    supabase.from('sms_packs').select('id, name, credits, price_pence').eq('active', true).order('sort'),
    supabase.from('sms_messages').select('id, to_phone, body, segments, status, created_at').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(30),
    supabase.from('sms_ledger').select('id, delta, reason, created_at').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(30),
  ]);
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="hv-msg mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">SMS credits</h1>
        <p className="mb-6 text-sm text-slate-500">Text visitors from the calendar, for example when you are running late for a viewing.</p>
        <SmsManager agencyId={au.agent_id} balance={bal?.balance ?? 0} lowAt={10} packs={(packs as any[]) || []} messages={(msgs as any[]) || []} ledger={(led as any[]) || []} paid={searchParams?.paid === '1'} />
      </main>
    </div>
  );
}
