export const runtime = 'edge';
import { AgentNav } from '@/components/layout/agent-nav';
import { ProgressionBoard } from '@/components/dashboard/progression-board';
import { agentPage, addressOf } from '@/lib/agent-page';

export const metadata = { title: 'Sales progression', robots: { index: false } };

export default async function ProgressionPage() {
  const { supabase, user, agencyId } = await agentPage();
  const [{ data: rows }, { data: props }] = await Promise.all([
    supabase.from('sales_progress').select('*').eq('agency_id', agencyId).order('stage_changed_at', { ascending: false }).limit(300),
    supabase.from('properties').select('id, address_line_1, town, price, status, listing_type').eq('agency_id', agencyId).in('status', ['available', 'under_offer', 'sold']).order('created_at', { ascending: false }).limit(400),
  ]);
  const label = new Map((props || []).map((p: any) => [p.id, addressOf(p)]));
  const tracked = new Set((rows || []).map((r: any) => r.property_id));
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Sales progression</h1>
        <p className="mb-6 max-w-2xl text-sm text-slate-500">Track each sale from accepted offer to completion, and see at a glance which ones have gone quiet.</p>
        <ProgressionBoard
          agencyId={agencyId}
          rows={((rows as any[]) || []).map((r) => ({ ...r, label: label.get(r.property_id) || 'Listing' }))}
          options={((props as any[]) || []).filter((p) => !tracked.has(p.id) && p.listing_type !== 'rent').map((p) => ({ id: p.id, label: addressOf(p), price: p.price }))}
        />
      </main>
    </div>
  );
}
