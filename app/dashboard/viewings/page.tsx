export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { ViewingsManager, type ViewingRow } from '@/components/dashboard/viewings-manager';

export default async function ViewingsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');

  const [{ data: vs }, { data: ps }, { data: ag }] = await Promise.all([
    supabase.from('viewings').select('id, visitor_name, visitor_phone, starts_at, status, notes, property_id').eq('agency_id', au.agent_id).order('starts_at', { ascending: false }).limit(200),
    supabase.from('properties').select('id, address_line_1, town, postcode, status').eq('agency_id', au.agent_id).in('status', ['available', 'under_offer']).order('created_at', { ascending: false }).limit(200),
    supabase.from('agents').select('viewing_hours, viewing_slot_minutes').eq('id', au.agent_id).maybeSingle(),
  ]);
  const label = (p: any) => [p.address_line_1, p.town].filter(Boolean).join(', ') || 'Listing';
  const byId = new Map((ps || []).map((p: any) => [p.id, label(p)]));
  const rows: ViewingRow[] = (vs || []).map((v: any) => ({ ...v, propertyLabel: byId.get(v.property_id) || 'No property linked' }));
  const opts = (ps || []).map((p: any) => ({ id: p.id as string, label: label(p) }));

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Viewings</h1>
        <p className="mb-6 text-sm text-slate-500">Book and track viewings. Today&apos;s bookings also show on your overview.</p>
        <ViewingsManager agencyId={au.agent_id} rows={rows} properties={opts} viewingHours={(ag?.viewing_hours as any) ?? null} slotMinutes={ag?.viewing_slot_minutes ?? 30} />
      </main>
    </div>
  );
}
