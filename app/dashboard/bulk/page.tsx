export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { BulkListings } from '@/components/dashboard/bulk-listings';

export const metadata = { title: 'Bulk edit', robots: { index: false } };

export default async function BulkPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { data } = await supabase.from('properties').select('id, title, address_line_1, town, price, status, listing_type').eq('agency_id', au.agent_id).in('status', ['available', 'under_offer', 'withdrawn', 'scheduled']).order('created_at', { ascending: false }).limit(500);
  const rows = ((data as any[]) || []).map((p) => ({ id: p.id, title: p.title || [p.address_line_1, p.town].filter(Boolean).join(', ') || 'Untitled', price: p.price, status: p.status, listing_type: p.listing_type }));
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Bulk edit</h1>
        <p className="mt-1 mb-5 max-w-2xl text-sm text-slate-600">Tick several homes and change them together: reduce prices, pause, resume or mark under offer. Duplicate one home to start a similar listing as a paused draft. Reductions are shown to buyers as a price reduction.</p>
        {rows.length === 0 ? <p className="text-sm text-slate-500">No homes to edit.</p> : <BulkListings rows={rows} />}
      </main>
    </div>
  );
}
