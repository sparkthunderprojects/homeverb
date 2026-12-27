export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { OpenHouseManager, type OhEvent, type OhCheckin } from '@/components/dashboard/open-house-manager';

export const metadata = { title: 'Open houses', robots: { index: false } };

export default async function OpenHousePage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: evs }, { data: ps }] = await Promise.all([
    supabase.from('open_house_events').select('id, code, property_id, starts_at, ends_at').eq('agency_id', au.agent_id).order('starts_at', { ascending: false }).limit(60),
    supabase.from('properties').select('id, address_line_1, town, postcode, open_house_start, open_house_end').eq('agency_id', au.agent_id).in('status', ['available', 'under_offer']).order('created_at', { ascending: false }).limit(200),
  ]);
  const ids = (evs || []).map((e: any) => e.id);
  const { data: cks } = ids.length
    ? await supabase.from('open_house_checkins').select('id, event_id, name, contact, situation, contact_ok, brochure_ok, mark, created_at').in('event_id', ids).order('created_at', { ascending: true }).limit(2000)
    : { data: [] as any[] };
  const label = (p: any) => [p.address_line_1, p.town].filter(Boolean).join(', ') || 'Listing';
  const byId = new Map((ps || []).map((p: any) => [p.id, p]));
  const events: OhEvent[] = (evs || []).map((e: any) => ({ ...e, address: byId.get(e.property_id) ? label(byId.get(e.property_id)) : 'Listing no longer live' }));
  const props = (ps || []).map((p: any) => ({ id: p.id as string, label: label(p), start: (p.open_house_start as string | null) ?? null, end: (p.open_house_end as string | null) ?? null }));
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Open houses</h1>
        <p className="mb-6 text-sm text-slate-500">Print a sign with a QR code. Visitors sign in on their own phone, and you get the list afterwards.</p>
        <OpenHouseManager events={events} checkins={(cks as OhCheckin[]) || []} properties={props} />
      </main>
    </div>
  );
}
