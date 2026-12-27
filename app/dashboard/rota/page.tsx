export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';
import { RotaManager } from '@/components/dashboard/rota-manager';

export const metadata = { title: 'Viewing rota', robots: { index: false } };

export default async function RotaPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const now = new Date();
  const days = Array.from({ length: 14 }, (_, i) => new Date(now.getTime() + i * 86400000).toLocaleDateString('en-CA', { timeZone: 'Europe/London' }));
  const end = new Date(now.getTime() + 15 * 86400000).toISOString();
  const [{ data: tm }, { data: sh }, { data: vs }] = await Promise.all([
    supabase.from('agent_profiles').select('id, full_name').eq('agency_id', au.agent_id).order('full_name').limit(100),
    supabase.from('rota_shifts').select('id, profile_id, starts_at, ends_at, note').eq('agency_id', au.agent_id).gte('ends_at', now.toISOString()).lte('starts_at', end).order('starts_at').limit(500),
    supabase.from('viewings').select('id, visitor_name, starts_at, duration_minutes, property_id').eq('agency_id', au.agent_id).eq('status', 'booked').gte('starts_at', now.toISOString()).lte('starts_at', end).order('starts_at').limit(300),
  ]);
  const shifts = (sh as any[]) || [];
  const uncovered = ((vs as any[]) || []).filter((v) => !shifts.some((s) => new Date(s.starts_at) <= new Date(v.starts_at) && new Date(v.starts_at) < new Date(s.ends_at)));
  const ids = Array.from(new Set(uncovered.map((v) => v.property_id).filter(Boolean)));
  const { data: ps } = ids.length ? await supabase.from('properties').select('id, address_line_1, town').in('id', ids) : { data: [] as any[] };
  const pl = new Map((ps || []).map((p: any) => [p.id, [p.address_line_1, p.town].filter(Boolean).join(', ')]));
  const team = ((tm as any[]) || []).map((t) => ({ id: t.id as string, name: t.full_name as string }));
  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Viewing rota</h1>
        <p className="mt-1 mb-5 max-w-2xl text-sm text-slate-600">Who is covering viewings over the next two weeks. Booked viewings that fall outside any shift are listed below so you can fill the gap. Only your team sees this.</p>
        {uncovered.length > 0 && (
          <div className="mb-5 border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" style={{ borderRadius: 3 }}>
            <p className="font-semibold">{uncovered.length} booked {uncovered.length === 1 ? 'viewing is' : 'viewings are'} not covered by a shift</p>
            <ul className="mt-1">{uncovered.slice(0, 10).map((v) => <li key={v.id}>{new Date(v.starts_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })}: {pl.get(v.property_id) || 'viewing'} ({v.visitor_name || 'visitor'})</li>)}</ul>
            <p className="mt-2"><Link href="/dashboard/viewings" className="underline">Open viewings</Link></p>
          </div>
        )}
        <RotaManager agencyId={au.agent_id} team={team} shifts={shifts} days={days} />
      </main>
    </div>
  );
}
