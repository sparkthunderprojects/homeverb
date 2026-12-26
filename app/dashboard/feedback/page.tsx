export const runtime = 'edge';
import { AgentNav } from '@/components/layout/agent-nav';
import { FeedbackSummary } from '@/components/dashboard/feedback-summary';
import { agentPage, addressOf } from '@/lib/agent-page';

export const metadata = { title: 'Viewing feedback', robots: { index: false } };

export default async function FeedbackPage() {
  const { supabase, user, agencyId } = await agentPage();
  const [{ data: fb }, { data: props }] = await Promise.all([
    supabase.from('viewing_feedback').select('property_id, price, condition, interest, notes, created_at').eq('agency_id', agencyId).order('created_at', { ascending: false }).limit(1000),
    supabase.from('properties').select('id, address_line_1, town').eq('agency_id', agencyId).limit(500),
  ]);
  const name = new Map((props || []).map((p: any) => [p.id, addressOf(p)]));
  const by = new Map<string, any[]>();
  (fb || []).forEach((f: any) => by.set(f.property_id, [...(by.get(f.property_id) || []), f]));
  const groups = Array.from(by.entries()).map(([id, list]) => ({ id, label: name.get(id) || 'Listing', list }));
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Viewing feedback</h1>
        <p className="mb-6 text-sm text-slate-500">Feedback you log after viewings is gathered here, ready to copy into an update for the vendor.</p>
        <FeedbackSummary groups={groups} />
      </main>
    </div>
  );
}
