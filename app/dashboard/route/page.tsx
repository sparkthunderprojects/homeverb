export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { PrintButton } from '@/components/report/print-button';
import { SmartDay, type DayStopIn } from '@/components/dashboard/smart-day';

export const metadata = { title: 'Day route', robots: { index: false } };

export default async function RoutePage({ searchParams }: { searchParams: { date?: string } }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.date || '') ? searchParams.date! : new Date().toISOString().slice(0, 10);
  const from = new Date(`${date}T00:00:00Z`); from.setUTCHours(from.getUTCHours() - 1);
  const to = new Date(`${date}T23:59:59Z`);
  const { data: vs } = await supabase.from('viewings').select('id, visitor_name, starts_at, property_id, status').eq('agency_id', au.agent_id).eq('status', 'booked').gte('starts_at', from.toISOString()).lte('starts_at', to.toISOString()).order('starts_at').limit(60);
  const day = (vs || []).filter((v: any) => new Date(v.starts_at).toLocaleDateString('en-CA', { timeZone: 'Europe/London' }) === date);
  const { data: ag } = await supabase.from('agents').select('viewing_slot_minutes').eq('id', au.agent_id).maybeSingle();
  const ids = Array.from(new Set(day.map((v: any) => v.property_id).filter(Boolean)));
  const { data: ps } = ids.length ? await supabase.from('properties').select('id, address_line_1, town, postcode, latitude, longitude').in('id', ids) : { data: [] as any[] };
  const pm = new Map((ps || []).map((p: any) => [p.id, p]));
  const stops: DayStopIn[] = day.map((v: any) => { const p: any = pm.get(v.property_id); return { id: v.id, startMs: new Date(v.starts_at).getTime(), time: new Date(v.starts_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }), visitor: v.visitor_name || '-', label: p ? [p.address_line_1, p.town, p.postcode].filter(Boolean).join(', ') : 'No property linked', lat: p?.latitude ?? null, lng: p?.longitude ?? null }; });
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="print:hidden"><AgentNav userEmail={user.email || ''} /></div>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Day route</h1>
        <form className="mt-3 mb-5 flex items-center gap-2 text-sm print:hidden"><input type="date" name="date" defaultValue={date} className="border border-slate-300 px-2 py-1.5" style={{ borderRadius: 3 }} /><button className="bg-[#124E50] px-3 py-1.5 font-semibold text-white" style={{ borderRadius: 3 }}>Show day</button>{stops.length > 0 && <PrintButton />}</form>
        <p className="mb-3 text-sm text-slate-600">{new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}. Booked viewings in time order, with typical drive times between them. These are not live traffic.</p>
        {stops.length === 0 ? <p className="text-sm text-slate-500">No booked viewings on this day.</p> : <SmartDay stops={stops} slotMinutes={ag?.viewing_slot_minutes ?? 30} />}
      </main>
    </div>
  );
}
