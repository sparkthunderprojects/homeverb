export const runtime = 'edge';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { CalendarApp } from '@/components/calendar/calendar-app';

export const metadata = { title: 'Calendar', robots: { index: false } };

export default async function CalendarPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const [{ data: agency }, { data: profiles }, { data: props }, { data: vals }] = await Promise.all([
    supabase.from('agents').select('name, viewing_slot_minutes, calendar_token').eq('id', au.agent_id).maybeSingle(),
    supabase.from('agent_profiles').select('id, full_name').eq('agency_id', au.agent_id).order('full_name'),
    supabase.from('properties').select('id, address_line_1, town').eq('agency_id', au.agent_id).in('status', ['available', 'under_offer']).order('created_at', { ascending: false }).limit(300),
    supabase.from('valuation_requests').select('id, name, address, postcode').eq('agency_id', au.agent_id).eq('status', 'new').limit(50),
  ]);
  return (
      <CalendarApp
        agencyId={au.agent_id}
        agencyName={agency?.name || 'Your agency'}
        slotMinutes={agency?.viewing_slot_minutes || 30}
        calendarToken={agency?.calendar_token || null}
        profiles={(profiles || []).map((p: any) => ({ id: p.id, name: p.full_name }))}
        properties={(props || []).map((p: any) => ({ id: p.id, label: [p.address_line_1, p.town].filter(Boolean).join(', ') }))}
        valuations={(vals || []).map((v: any) => { const a = [v.address, v.postcode].filter(Boolean).join(', '); return { id: v.id, address: a, label: `${v.name || 'Request'}${a ? ' · ' + a : ''}` }; })}
      />
  );
}
