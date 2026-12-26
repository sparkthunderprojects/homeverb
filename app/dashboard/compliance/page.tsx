export const runtime = 'edge';
import { AgentNav } from '@/components/layout/agent-nav';
import { AmlManager } from '@/components/dashboard/aml-manager';
import { agentPage } from '@/lib/agent-page';

export const metadata = { title: 'ID and AML checklist', robots: { index: false } };

export default async function CompliancePage() {
  const { supabase, user, agencyId } = await agentPage();
  const { data } = await supabase.from('aml_checks').select('id, client_name, client_email, role, id_seen, address_seen, funds_checked, aml_done, checked_on, notes').eq('agency_id', agencyId).order('created_at', { ascending: false }).limit(500);
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">ID and AML checklist</h1>
        <p className="mb-5 text-sm text-slate-500">Tick off each client&apos;s checks. The Offers page warns you if a buyer&apos;s checks are not finished.</p>
        <AmlManager agencyId={agencyId} rows={(data as any[]) || []} />
      </main>
    </div>
  );
}
