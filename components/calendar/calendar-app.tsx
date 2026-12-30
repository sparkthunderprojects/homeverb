'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, CheckSquare, ChevronLeft, ChevronRight, Home, LayoutDashboard, Mail, Search, Sun, Users } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import {
  addDays, addMonths, dateKey, findClashes, isoWeek, loadCalendarRange, moveItem, sameDay, startOfDay, startOfWeek, travelHops,
  type CalItem, type CalTask, type Notice, type Profile,
} from '@/lib/agent-calendar';
import { AgendaView, MonthGrid, PERSON_COLOURS, TimeGrid, initials, monthDays, type PersonMap } from './time-grid';
import { ItemPopover } from './item-popover';
import { NewEventDialog, type Opt } from './new-event-dialog';
import { SubscribeDialog } from './subscribe-dialog';
import { sendVisitorText } from '@/lib/sms-client';

type View = 'day' | 'week' | 'month' | 'agenda';
type TypeKey = 'viewing' | 'valuation' | 'other';
const typeOf = (i: CalItem): TypeKey => (i.kind === 'viewing' ? 'viewing' : i.kind === 'valuation' ? 'valuation' : 'other');
const TYPES: { key: TypeKey; label: string; colour: string }[] = [
  { key: 'viewing', label: 'Viewings', colour: '#1F6F6A' }, { key: 'valuation', label: 'Valuations', colour: '#E8B04A' }, { key: 'other', label: 'Meetings and other', colour: '#9AA5AB' },
];
const RAIL = [
  { href: '/dashboard', label: 'Overview', Icon: LayoutDashboard }, { href: '/dashboard/today', label: 'Today', Icon: Sun }, { href: '/dashboard/calendar', label: 'Calendar', Icon: CalendarDays, on: true },
  { href: '/dashboard/tasks', label: 'Tasks', Icon: CheckSquare }, { href: '/dashboard/enquiries', label: 'Enquiries', Icon: Mail }, { href: '/dashboard/listings', label: 'Listings', Icon: Home }, { href: '/dashboard/team', label: 'Team', Icon: Users },
];
const seg = 'px-3 py-1 text-[13px] rounded-md';
const ghost = 'rounded-lg border border-[var(--ag-rule)] bg-[var(--ag-field)] px-3 py-1.5 text-[13px] font-semibold hover:bg-[var(--ag-wash)]';

export function CalendarApp({ agencyId, agencyName, slotMinutes, calendarToken, profiles, properties, valuations }: {
  agencyId: string; agencyName: string; slotMinutes: number; calendarToken: string | null; profiles: Profile[]; properties: Opt[]; valuations: (Opt & { address: string })[];
}) {
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [now, setNow] = useState<Date | null>(null);
  const [anchor, setAnchor] = useState<Date | null>(null);
  const [view, setView] = useState<View>('week');
  const [items, setItems] = useState<CalItem[]>([]);
  const [tasks, setTasks] = useState<CalTask[]>([]);
  const [range, setRange] = useState<{ from: Date; to: Date } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [hiddenPeople, setHiddenPeople] = useState<Set<string>>(new Set());
  const [hiddenTypes, setHiddenTypes] = useState<Set<TypeKey>>(new Set());
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<{ item: CalItem; rect: DOMRect } | null>(null);
  const [nd, setNd] = useState<{ start: Date; kind: 'viewing' | 'valuation' | 'meeting' | 'photos' | 'other' | 'task' } | null>(null);
  const [subscribe, setSubscribe] = useState(false);
  const [miniMonth, setMiniMonth] = useState<Date | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [flash, setFlash] = useState('');
  const [sending, setSending] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    const n = new Date();
    setNow(n); setAnchor(startOfDay(n)); setMiniMonth(new Date(n.getFullYear(), n.getMonth(), 1));
    if (window.innerWidth < 900) setView('day');
    const t = setInterval(() => setNow(new Date()), 60000); // clock only, no network
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setSel(null); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const days = useMemo(() => {
    if (!anchor) return [] as Date[];
    if (view === 'day') return [anchor];
    if (view === 'agenda') return Array.from({ length: 31 }, (_, i) => addDays(anchor, i));
    if (view === 'week') { const s = startOfWeek(anchor); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); }
    return monthDays(anchor);
  }, [anchor, view]);

  const load = useCallback(async (from: Date, to: Date) => {
    const id = ++reqId.current;
    setLoading(true); setLoadErr('');
    try {
      const r = await loadCalendarRange(sb, agencyId, from, to, slotMinutes);
      if (id !== reqId.current) return;
      setItems(r.items); setTasks(r.tasks); setRange({ from, to });
    } catch {
      if (id === reqId.current) setLoadErr('Could not load your calendar. Check your connection and try again.');
    } finally { if (id === reqId.current) setLoading(false); }
  }, [sb, agencyId, slotMinutes]);

  useEffect(() => {
    if (!days.length) return;
    const first = startOfDay(days[0]), last = addDays(startOfDay(days[days.length - 1]), 1);
    if (range && first >= range.from && last <= range.to) return;
    load(addDays(first, -21), addDays(last, 45));
  }, [days, range, load]);
  const reload = useCallback(() => { if (range) load(range.from, range.to); }, [range, load]);

  const people: PersonMap = useMemo(() => new Map(profiles.map((p, i) => [p.id, { name: p.name, colour: PERSON_COLOURS[i % PERSON_COLOURS.length] }])), [profiles]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((i) => {
      if (hiddenTypes.has(typeOf(i))) return false;
      if (hiddenPeople.has(i.assignedTo || 'none')) return false;
      if (needle && !`${i.title} ${i.who || ''} ${i.address || ''} ${i.notes || ''}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [items, hiddenTypes, hiddenPeople, q]);
  const clashes = useMemo(() => findClashes(visible), [visible]);
  const hops = useMemo(() => travelHops(visible), [visible]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const inView = useMemo(() => {
    if (!days.length) return [] as CalItem[];
    const a = startOfDay(days[0]).getTime(), b = addDays(startOfDay(days[days.length - 1]), 1).getTime();
    return visible.filter((i) => i.start.getTime() >= a && i.start.getTime() < b);
  }, [visible, days]);
  const [startHour, endHour] = useMemo(() => {
    let lo = 7, hi = 20;
    for (const i of inView) { if (i.allDay) continue; lo = Math.min(lo, i.start.getHours()); hi = Math.max(hi, Math.min(24, i.end.getHours() + (i.end.getMinutes() ? 1 : 0))); }
    return [lo, hi];
  }, [inView]);

  const unconfirmed = useMemo(() => (now ? items.filter((i) => i.src === 'viewing' && i.status === 'requested' && i.start >= now).sort((a, b) => a.start.getTime() - b.start.getTime()) : []), [items, now]);
  const keysOut = useMemo(() => items.filter((i) => i.src === 'viewing' && i.keyOutAt && !i.keyBackAt).sort((a, b) => a.start.getTime() - b.start.getTime()), [items]);
  const needSecond = useMemo(() => (now ? items.filter((i) => i.src === 'viewing' && i.needsTwo && !i.secondAssignedTo && i.start >= now).sort((a, b) => a.start.getTime() - b.start.getTime()) : []), [items, now]);
  const clashList = useMemo(() => (now ? visible.filter((i) => clashes.has(i.id) && i.end >= now).sort((a, b) => a.start.getTime() - b.start.getTime()) : []), [visible, clashes, now]);

  const flashMsg = (m: string) => { setFlash(m); setTimeout(() => setFlash(''), 4000); };
  const onChanged = useCallback((n?: Notice) => { reload(); if (n) setNotice(n); }, [reload]);
  const onMoveItem = useCallback(async (it: CalItem, ns: Date, ne: Date) => {
    setItems((cur) => cur.map((x) => (x.id === it.id ? { ...x, start: ns, end: ne } : x))); // show it straight away
    const ok = await moveItem(sb, it, ns, ne);
    if (!ok) { flashMsg('That move did not save, so it went back.'); }
    reload();
    if (ok && it.src === 'viewing' && (it.email || it.phone) && ns.getTime() !== it.start.getTime()) setNotice({ viewingId: it.id.slice(2), action: 'moved', name: it.who, email: it.email, phone: it.phone, when: ns });
  }, [sb, reload]);
  const onToggleTask = useCallback(async (t: CalTask) => {
    setTasks((cur) => cur.filter((x) => x.id !== t.id));
    const { error } = await sb.from('agent_tasks').update({ done_at: new Date().toISOString() }).eq('id', t.id);
    if (error) { flashMsg('That did not save.'); reload(); }
  }, [sb, reload]);
  const sendText = async () => {
    if (!notice) return;
    setSending(true);
    const r = await sendVisitorText(sb, notice.viewingId, notice.action);
    flashMsg(r.ok ? `Text sent to ${notice.name || 'the visitor'}.` : r.message);
    setSending(false); setNotice(null);
  };
  const sendNotice = async () => {
    if (!notice) return;
    setSending(true);
    try {
      const r = await fetch('/api/calendar/notify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ viewingId: notice.viewingId, action: notice.action }) });
      const j = await r.json().catch(() => ({}));
      flashMsg(r.ok ? `Email sent to ${notice.name || 'the visitor'}.` : j.error === 'not_configured' ? 'Email sending is not switched on yet. Please phone or email them yourself.' : j.error === 'no_email' ? 'There is no email address for this visitor.' : 'The email did not send. Please try again or contact them yourself.');
    } catch { flashMsg('The email did not send. Please check your connection.'); }
    setSending(false); setNotice(null);
  };

  const openById = (id: string) => { const it = byId.get(id); if (!it) return; setAnchor(startOfDay(it.start)); if (view === 'month') setView('week'); setPending(id); };
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => {
      const el = document.querySelector(`[data-cal-id="${pending}"]`);
      const it = byId.get(pending);
      if (el && it) { setSel({ item: it, rect: el.getBoundingClientRect() }); (el as HTMLElement).scrollIntoView({ block: 'center' }); }
      setPending(null);
    }, 120);
    return () => clearTimeout(t);
  }, [pending, byId, days]);

  if (!now || !anchor || !miniMonth) return <div className="flex h-[100dvh] items-center justify-center text-sm text-[var(--ag-muted)]">Loading your calendar…</div>;

  const step = (dir: 1 | -1) => setAnchor(view === 'month' ? addMonths(anchor, dir) : addDays(anchor, dir * (view === 'week' ? 7 : view === 'agenda' ? 30 : 1)));
  const first = days[0], last = days[days.length - 1];
  const title = view === 'agenda' ? `From ${anchor.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : view === 'day' ? anchor.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : view === 'month' ? anchor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : first.getMonth() === last.getMonth() ? `${first.getDate()} to ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`
    : `${first.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} to ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const roundedNow = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1, 0);
  const toggle = <T,>(set: Set<T>, v: T) => { const n = new Set(set); n.has(v) ? n.delete(v) : n.add(v); return n; };
  const mini = monthDays(miniMonth);
  const dayHasItems = new Set(items.map((i) => dateKey(i.start)));
  const weekStart = startOfWeek(anchor).getTime();
  const selClash = sel ? Array.from(clashes).length && sel.item && clashes.has(sel.item.id)
    ? visible.filter((o) => o.id !== sel.item.id && o.assignedTo === sel.item.assignedTo && o.start < sel.item.end && o.end > sel.item.start).map((o) => o.title) : [] : [];

  return (
    <div className="hv-cal flex h-[100dvh] overflow-hidden bg-[var(--ag-paper)] text-[var(--ag-ink)]">
      <nav aria-label="Agent workspace" className="flex w-[52px] shrink-0 flex-col items-center gap-1 bg-[#0E3F41] py-3">
        <Link href="/dashboard" aria-label="Back to the workspace overview" className="mb-3 flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#5eead4] text-sm font-extrabold text-[#0E3F41]">H</Link>
        {RAIL.map(({ href, label, Icon, on }) => (
          <Link key={href} href={href} title={label} aria-label={label} aria-current={on ? 'page' : undefined} className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${on ? 'bg-white/20 text-white' : 'text-[#a9cfcb] hover:bg-white/10 hover:text-white'}`}><Icon className="h-[18px] w-[18px]" /></Link>
        ))}
      </nav>

      <aside className="hidden w-[236px] shrink-0 flex-col gap-4 overflow-y-auto border-r border-[var(--ag-rule)] bg-[var(--ag-wash)] p-3 lg:flex">
        <div><b className="block text-[15px]">{agencyName}</b><span className="text-xs text-[var(--ag-muted)]">Calendar</span></div>
        <button type="button" onClick={() => setNd({ start: roundedNow, kind: 'viewing' })} className="rounded-lg bg-[var(--ag-action)] px-3 py-2 text-left text-sm font-semibold text-[var(--ag-on-action)]">+ New</button>
        <div>
          <div className="mb-1 flex items-center justify-between text-sm font-semibold">
            <span>{miniMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span>
            <span className="flex gap-0.5">
              <button type="button" aria-label="Previous month" onClick={() => setMiniMonth(addMonths(miniMonth, -1))} className="rounded p-0.5 hover:bg-[var(--ag-rule)]"><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" aria-label="Next month" onClick={() => setMiniMonth(addMonths(miniMonth, 1))} className="rounded p-0.5 hover:bg-[var(--ag-rule)]"><ChevronRight className="h-4 w-4" /></button>
            </span>
          </div>
          <div className="grid grid-cols-7 text-center text-[11px] text-[var(--ag-faint)]">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="py-0.5">{d}</span>)}</div>
          <div className="grid grid-cols-7 text-center text-[11.5px]">
            {mini.map((d) => {
              const inWeek = view !== 'day' && startOfWeek(d).getTime() === weekStart;
              const today = sameDay(d, now);
              const other = d.getMonth() !== miniMonth.getMonth();
              return (
                <button key={d.getTime()} type="button" onClick={() => { setAnchor(startOfDay(d)); }} className={`relative py-[5px] ${inWeek ? 'bg-[var(--ag-rule)]/60' : ''} ${other ? 'text-[var(--ag-faint)]' : ''}`}>
                  <span className={today ? 'inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--ag-action)] font-bold text-[var(--ag-on-action)]' : ''}>{d.getDate()}</span>
                  {dayHasItems.has(dateKey(d)) && !today && <i className="absolute bottom-0.5 left-1/2 h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-[var(--ag-action)]" />}
                </button>
              );
            })}
          </div>
        </div>
        <section aria-label="Needs attention" className="rounded-lg border border-[var(--ag-rule)] bg-[var(--ag-field)] p-2.5">
          <h2 className="mb-1.5 text-xs font-semibold text-[var(--ag-muted)]">Needs attention</h2>
          <Row n={unconfirmed.length} tone="amber" text="Unconfirmed viewings" action="Review" onClick={() => unconfirmed[0] && openById(unconfirmed[0].id)} />
          <Row n={clashList.length} tone="red" text="Clashes coming up" action="Fix" onClick={() => clashList[0] && openById(clashList[0].id)} />
          <Row n={needSecond.length} tone="amber" text="Need a second negotiator" action="Assign" onClick={() => needSecond[0] && openById(needSecond[0].id)} />
          <Row n={keysOut.length} tone="red" text="Keys not returned" action="Check" onClick={() => keysOut[0] && openById(keysOut[0].id)} />
          <Row n={valuations.length} tone="teal" text="Valuations to book" action="Book" onClick={() => setNd({ start: roundedNow, kind: 'valuation' })} />
        </section>
        <section aria-label="Team">
          <h2 className="mb-1 text-xs font-semibold text-[var(--ag-muted)]">Team</h2>
          {profiles.map((p) => (
            <label key={p.id} className="flex cursor-pointer items-center gap-2 py-1 text-[12.5px]">
              <input type="checkbox" className="h-3.5 w-3.5 accent-[var(--ag-action)]" checked={!hiddenPeople.has(p.id)} onChange={() => setHiddenPeople(toggle(hiddenPeople, p.id))} />
              <span className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ background: people.get(p.id)?.colour }}>{initials(p.name)}</span>{p.name}
            </label>
          ))}
          <label className="flex cursor-pointer items-center gap-2 py-1 text-[12.5px]">
            <input type="checkbox" className="h-3.5 w-3.5 accent-[var(--ag-action)]" checked={!hiddenPeople.has('none')} onChange={() => setHiddenPeople(toggle(hiddenPeople, 'none'))} />
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--ag-rule)] text-[10px] font-bold">?</span>Nobody assigned
          </label>
          {!profiles.length && <p className="mt-1 text-xs text-[var(--ag-muted)]">Add team members under <Link href="/dashboard/team" className="underline">Team</Link> to give viewings an owner.</p>}
        </section>
        <section aria-label="Show">
          <h2 className="mb-1 text-xs font-semibold text-[var(--ag-muted)]">Show</h2>
          {TYPES.map((t) => (
            <label key={t.key} className="flex cursor-pointer items-center gap-2 py-1 text-[12.5px]">
              <input type="checkbox" className="h-3.5 w-3.5 accent-[var(--ag-action)]" checked={!hiddenTypes.has(t.key)} onChange={() => setHiddenTypes(toggle(hiddenTypes, t.key))} />
              <span className="h-3 w-3 rounded-[3px]" style={{ background: t.colour }} />{t.label}
            </label>
          ))}
        </section>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col bg-[var(--ag-field)]">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--ag-rule)] px-3 py-2">
          <h1 className="mr-1 whitespace-nowrap text-[17px] font-bold tracking-tight">{title}</h1>
          {view === 'week' && <span className="rounded-full bg-[var(--ag-wash)] px-2 py-0.5 text-xs text-[var(--ag-muted)]">Week {isoWeek(first)}</span>}
          <button type="button" aria-label="Previous" onClick={() => step(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--ag-rule)] hover:bg-[var(--ag-wash)]"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => { setAnchor(startOfDay(now)); setMiniMonth(new Date(now.getFullYear(), now.getMonth(), 1)); }} className={ghost}>Today</button>
          <button type="button" aria-label="Next" onClick={() => step(1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--ag-rule)] hover:bg-[var(--ag-wash)]"><ChevronRight className="h-4 w-4" /></button>
          <div className="ml-1 flex rounded-lg bg-[var(--ag-wash)] p-0.5" role="group" aria-label="View">
            {(['day', 'week', 'month', 'agenda'] as View[]).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`${seg} capitalize ${view === v ? 'bg-[var(--ag-field)] font-semibold shadow-sm' : 'text-[var(--ag-muted)]'}`}>{v}</button>
            ))}
          </div>
          <label className="relative ml-auto">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ag-faint)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search the calendar" className="h-8 w-44 rounded-lg border border-[var(--ag-rule)] bg-[var(--ag-field)] pl-7 pr-2 text-[13px]" />
          </label>
          <button type="button" onClick={() => setSubscribe(true)} className={ghost}>Subscribe</button>
          <button type="button" onClick={() => setNd({ start: roundedNow, kind: 'viewing' })} className="rounded-lg bg-[var(--ag-action)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ag-on-action)] lg:hidden">+ New</button>
        </div>
        {loadErr && <div role="alert" className="flex items-center justify-between bg-[#FBE6E2] px-3 py-2 text-sm text-[#8d2a1a]"><span>{loadErr}</span><button type="button" className="font-semibold underline" onClick={() => range ? load(range.from, range.to) : setRange(null)}>Try again</button></div>}
        <div className={`flex min-h-0 flex-1 flex-col overflow-x-auto ${loading ? 'opacity-70' : ''}`}>
          <div className={`flex min-h-0 flex-1 flex-col ${view === 'week' ? 'min-w-[760px]' : ''}`}>
            {view === 'agenda' ? (
              <AgendaView days={days} items={visible.filter((i) => i.start >= startOfDay(anchor) && i.start < addDays(startOfDay(anchor), 31))} tasks={tasks} now={now} people={people} clashes={clashes} onSelect={(it, rect) => setSel({ item: it, rect })} onToggleTask={onToggleTask} />
            ) : view === 'month' ? (
              <MonthGrid anchor={anchor} days={days} items={visible} now={now} people={people} onDay={(d) => { setAnchor(startOfDay(d)); setView('day'); }} onSelect={(it, rect) => setSel({ item: it, rect })} />
            ) : (
              <TimeGrid
                days={days} items={inView} tasks={tasks} startHour={startHour} endHour={endHour} hops={hops} people={people} clashes={clashes} now={now}
                selectedId={sel?.item.id || null} onSelect={(it, rect) => setSel({ item: it, rect })} onSlot={(d) => setNd({ start: d, kind: 'viewing' })} onOpenTasks={() => { window.location.href = '/dashboard/tasks'; }} onToggleTask={onToggleTask} onMoveItem={onMoveItem}
              />
            )}
          </div>
        </div>
      </main>

      {sel && (
        <ItemPopover
          item={sel.item} rect={sel.rect} profiles={profiles} clashWith={selClash} hop={hops.find((h) => h.toId === sel.item.id) || null}
          onClose={() => setSel(null)} onChanged={onChanged}
        />
      )}
      {(notice || flash) && (
        <div role="status" className="fixed bottom-4 left-1/2 z-[60] flex max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-xl bg-[#12171C] px-4 py-3 text-sm text-white shadow-2xl">
          {notice ? (
            <>
              <span>{notice.action === 'moved' ? `Moved${notice.when ? ' to ' + notice.when.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}.` : notice.action === 'confirmed' ? 'Confirmed.' : 'Cancelled.'} Tell {notice.name || 'the visitor'}?</span>
              {notice.email && <button type="button" disabled={sending} onClick={sendNotice} className="rounded-md bg-white px-3 py-1 font-semibold text-[#12171C] disabled:opacity-60">{sending ? 'Sending…' : 'Send email'}</button>}
              {notice.phone && <button type="button" disabled={sending} onClick={sendText} className="rounded-md bg-white px-3 py-1 font-semibold text-[#12171C] disabled:opacity-60">Send text</button>}
              <button type="button" onClick={() => setNotice(null)} className="font-semibold underline">No thanks</button>
            </>
          ) : <span>{flash}</span>}
        </div>
      )}
      {nd && <NewEventDialog agencyId={agencyId} profiles={profiles} properties={properties} valuations={valuations} slotMinutes={slotMinutes} start={nd.start} kind={nd.kind} onClose={() => setNd(null)} onSaved={reload} />}
      {subscribe && <SubscribeDialog agencyId={agencyId} initial={calendarToken} onClose={() => setSubscribe(false)} />}
    </div>
  );
}

function Row({ n, tone, text, action, onClick }: { n: number; tone: 'amber' | 'red' | 'teal'; text: string; action: string; onClick: () => void }) {
  const c = tone === 'amber' ? 'bg-[#FBF0DC] text-[#7a4f0c]' : tone === 'red' ? 'bg-[#FBE6E2] text-[#B3361F]' : 'bg-[#E3EFEE] text-[#124E50]';
  return (
    <div className="flex items-center justify-between border-t border-[var(--ag-rule)] py-1.5 text-[12px] first-of-type:border-t-0">
      <span className="flex items-center gap-2"><b className={`min-w-5 rounded-[5px] px-1.5 text-center ${n ? c : 'bg-[var(--ag-wash)] text-[var(--ag-faint)]'}`}>{n}</b>{text}</span>
      {n > 0 && <button type="button" onClick={onClick} className="font-semibold text-[var(--ag-action)]">{action}</button>}
    </div>
  );
}
