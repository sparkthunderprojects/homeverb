export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { OffersManager, type OfferRow } from '@/components/dashboard/offers-manager';

export default async function OffersPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const [{ data: os }, { data: ag }] = await Promise.all([
    supabase.from('offers').select('id, property_id, name, email, phone, amount, buyer_position, mortgage_status, conditions, status, agent_note, created_at, response_deadline').eq('agency_id', au.agent_id).order('created_at', { ascending: false }).limit(200),
    supabase.from('agents').select('accepts_online_offers').eq('id', au.agent_id).maybeSingle(),
  ]);
  const ids = Array.from(new Set((os || []).map((o: any) => o.property_id)));
  const { data: ps } = ids.length ? await supabase.from('properties').select('id, address_line_1, town, price').in('id', ids) : { data: [] as any[] };
  const byId = new Map((ps || []).map((p: any) => [p.id, p]));
  const rows: OfferRow[] = (os || []).map((o: any) => {
    const p: any = byId.get(o.property_id);
    return { ...o, propertyLabel: p ? [p.address_line_1, p.town].filter(Boolean).join(', ') : 'Listing', asking: p?.price ?? null };
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[900px] px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Offers</h1>
        <p className="mb-6 text-sm text-slate-500">Offers sent from your listings, grouped by property. You decide what goes to the seller. Nothing is accepted on the buyer&apos;s side until you say so.</p>
        <OffersManager agencyId={au.agent_id} rows={rows} accepting={ag?.accepts_online_offers !== false} />
      </main>
    </div>
  );
}
