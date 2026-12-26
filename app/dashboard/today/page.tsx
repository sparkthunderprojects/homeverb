export const runtime = 'edge';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AgentNav } from '@/components/layout/agent-nav';

export const metadata = { title: 'Today', robots: { index: false } };

/** Midnight to midnight for today in the UK, whatever the server's own clock says. */
function ukDay() {
  const now = new Date();
  const wall = (d: Date) => new Date(d.toLocaleString('en-US', { timeZone: 'Europe/London' }));
  const offset = wall(now).getTime() - new Date(now.toLocaleString('en-US', { timeZone: 'UTC' })).getTime();
  const w = wall(now);
  const start = new Date(Date.UTC(w.getFullYear(), w.getMonth(), w.getDate()) - offset);
  const key = `${w.getFullYear()}-${String(w.getMonth() + 1).padStart(2, '0')}-${String(w.getDate()).padStart(2, '0')}`;
  return { start, end: new Date(start.getTime() + 86400000), key, now };
}
const hm = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });

export default async function TodayPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/dashboard/login');
  const { data: au } = await supabase.from('agent_users').select('agent_id').eq('id', user.id).maybeSingle();
  if (!au) redirect('/dashboard/claim');
  const { start, end, key, now } = ukDay();
  const [{ data: vs }, { data: es }, { data: tk }, { data: enq }, { data: ps }] = await Promise.all([
    supabase.from('viewings').select('id, visitor_name, starts_at, status, property_id').eq('agency_id', au.agent_id).gte('starts_at', start.toISOString()).lt('starts_at', end.toISOString()).in('status', ['requested', 'booked']).order('starts_at'),
    supabase.from('agent_events').select('id, kind, title, starts_at, all_day').eq('agency_id', au.agent_id).gte('starts_at', start.toISOString()).lt('starts_at', end.toISOString()).order('starts_at'),
    supabase.from('agent_tasks').select('id, title, due_date').eq('agency_id', au.agent_id).is('done_at', null).not('due_date', 'is', null).lte('due_date', key).order('due_date').limit(50),
    supabase.from('enquiries').select('id, name, created_at, property_id').eq('agency_id', au.agent_id).is('responded_at', null).order('created_at').limit(20),
    supabase.from('properties').select('id, address_line_1, town').eq('agency_id', au.agent_id).limit(400),
  ]);
  // Quiet listings: live for sale or rent with no viewing booked and no enquiry in the last 14 days. Private to the agency.
  const QUIET_DAYS = 14;
  const since = new Date(now.getTime() - QUIET_DAYS * 86400000).toISOString();
  const [{ data: live }, { data: recentV }, { data: recentE }] = await Promise.all([
    supabase.from('properties').select('id, address_line_1, town, created_at, updated_at').eq('agency_id', au.agent_id).eq('status', 'available').lt('created_at', since).limit(400),
    supabase.from('viewings').select('property_id').eq('agency_id', au.agent_id).gte('created_at', since).limit(1000),
    supabase.from('enquiries').select('property_id').eq('agency_id', au.agent_id).gte('created_at', since).limit(1000),
  ]);
  const active = new Set([...(recentV || []), ...(recentE || [])].map((r: any) => r.property_id));
  const quiet = (live || []).filter((p: any) => !active.has(p.id)).map((p: any) => ({ id: p.id, text: [p.address_line_1, p.town].filter(Boolean).join(', ') || 'Listing', days: Math.floor((now.getTime() - new Date(p.created_at).getTime()) / 86400000) })).sort((a: any, b: any) => b.days - a.days).slice(0, 15);
  const addr = new Map((ps || []).map((p: any) => [p.id, [p.address_line_1, p.town].filter(Boolean).join(', ')]));
  const appts = [
    ...(vs || []).map((v: any) => ({ id: 'v' + v.id, at: v.starts_at, text: `Viewing: ${v.visitor_name || 'Visitor'}${addr.get(v.property_id) ? ' · ' + addr.get(v.property_id) : ''}`, unconfirmed: v.status === 'requested' })),
    ...(es || []).map((e: any) => ({ id: 'e' + e.id, at: e.starts_at, text: e.title, unconfirmed: false, allDay: e.all_day })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const waitH = (iso: string) => Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 3600000));
  const heading = new Date(start.getTime() + 43200000).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });

  return (
    <div className="min-h-screen bg-slate-50">
      <AgentNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Today</h1>
        <p className="mb-6 text-sm text-slate-500">{heading}</p>
        <Block title="Your diary" empty="Nothing booked today." cta={{ href: '/dashboard/calendar', label: 'Open calendar' }}>
          {appts.map((a: any) => (
            <li key={a.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <span className="w-14 shrink-0 font-semibold tabular-nums">{a.allDay ? 'All day' : hm(a.at)}</span>
              <span className="min-w-0 flex-1">{a.text}</span>
              {a.unconfirmed && <span className="rounded-[3px] bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900">Not confirmed</span>}
            </li>
          ))}
        </Block>
        <Block title="Tasks due" empty="No tasks due." cta={{ href: '/dashboard/tasks', label: 'All tasks' }}>
          {(tk || []).map((t: any) => (
            <li key={t.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <span className="min-w-0 flex-1">{t.title}</span>
              {t.due_date < key && <span className="rounded-[3px] bg-red-100 px-1.5 py-0.5 text-[11px] font-semibold text-red-800">Overdue</span>}
            </li>
          ))}
        </Block>
        <Block title="Enquiries waiting for a reply" empty="You have replied to everyone." cta={{ href: '/dashboard/enquiries', label: 'Open enquiries' }}>
          {(enq || []).map((e: any) => (
            <li key={e.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <span className="min-w-0 flex-1">{e.name || 'Enquiry'}{addr.get(e.property_id) ? ` · ${addr.get(e.property_id)}` : ''}</span>
              <span className="text-xs text-slate-500">{waitH(e.created_at) < 1 ? 'Under an hour' : waitH(e.created_at) < 48 ? `${waitH(e.created_at)} hours` : `${Math.round(waitH(e.created_at) / 24)} days`}</span>
            </li>
          ))}
        </Block>
        <Block title={`Quiet listings (no viewing or enquiry in ${QUIET_DAYS} days)`} empty="Every listing has had some interest lately." cta={{ href: '/dashboard/listings', label: 'Open listings' }}>
          {quiet.map((q: any) => (
            <li key={q.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <span className="min-w-0 flex-1">{q.text}</span>
              <span className="text-xs text-slate-500">Listed {q.days} days ago</span>
            </li>
          ))}
        </Block>
        <p className="text-xs text-slate-500">Only you see this. Ring the vendor before they ask you why it is quiet.</p>
      </main>
    </div>
  );
}

function Block({ title, empty, cta, children }: { title: string; empty: string; cta: { href: string; label: string }; children: React.ReactNode }) {
  const items = Array.isArray(children) ? children.flat().filter(Boolean) : children ? [children] : [];
  return (
    <section className="mb-6" aria-label={title}>
      <div className="mb-1.5 flex items-baseline justify-between"><h2 className="text-sm font-semibold text-slate-800">{title}</h2><Link href={cta.href} className="text-xs font-semibold text-[#124E50] underline underline-offset-2">{cta.label}</Link></div>
      {items.length === 0 ? <p className="rounded-[3px] border border-slate-200 bg-white p-4 text-sm text-slate-500">{empty}</p> : <ul className="divide-y divide-slate-200 rounded-[3px] border border-slate-200 bg-white">{items}</ul>}
    </section>
  );
}
