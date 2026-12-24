'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { addDays, addMonths, dateKey, findClashes, isoWeek, sameDay, startOfDay, startOfWeek, toLocalInput, type CalItem, type CalTask } from '@/lib/agent-calendar';
import { AgendaView, MonthGrid, TimeGrid, monthDays, type PersonMap } from '@/components/calendar/time-grid';
import { KINDS } from '@/lib/broker-ws';

type View = 'day' | 'week' | 'month' | 'agenda';
const NO = { keyOutAt: null, keyBackAt: null, needsTwo: false, secondAssignedTo: null, valuationRequestId: null, buyer: null };
const day = (s: string) => new Date(s + 'T00:00:00');
const seg = 'px-3 py-1 text-[13px] rounded-md';
const ghostBtn = 'rounded-lg border border-[var(--ag-rule)] bg-[var(--ag-field)] px-3 py-1.5 text-[13px] font-semibold hover:bg-[var(--ag-wash)]';
const field = 'w-full rounded-md border border-[var(--ag-rule)] bg-[var(--ag-field)] px-2 py-1.5 text-sm';
const NOPEOPLE: PersonMap = new Map();

export function BrokerCalendar({ brokerId, firmName, cases }: { brokerId: string; firmName: string; cases: { id: string; client_name: string }[] }) {
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [now, setNow] = useState<Date | null>(null);
  const [anchor, setAnchor] = useState<Date | null>(null);
  const [view, setView] = useState<View>('week');
  const [items, setItems] = useState<CalItem[]>([]);
  const [tasks, setTasks] = useState<CalTask[]>([]);
  const [range, setRange] = useState<{ from: Date; to: Date } | null>(null);
  const [loadErr, setLoadErr] = useState('');
  const [sel, setSel] = useState<{ item: CalItem; rect: DOMRect } | null>(null);
  const [nd, setNd] = useState<Date | null>(null);
  const [flash, setFlash] = useState('');
  const reqId = useRef(0);

  useEffect(() => {
    const n = new Date();
    setNow(n); setAnchor(startOfDay(n));
    if (window.innerWidth < 900) setView('day');
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSel(null); setNd(null); } };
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
    setLoadErr('');
    const f = from.toISOString(), t = to.toISOString();
    const fk = dateKey(from), tk = dateKey(to);
    const [a, c, tk2] = await Promise.all([
      sb.from('broker_appointments').select('id,title,kind,starts_at,duration_minutes,notes,done_at,case_id').eq('broker_id', brokerId).gte('starts_at', f).lt('starts_at', t).limit(1000),
      sb.from('broker_cases').select('id,client_name,property_address,target_date,offer_expires,product_end_date,stage').eq('broker_id', brokerId).neq('stage', 'lost').limit(1000),
      sb.from('broker_tasks').select('id,title,due_date').eq('broker_id', brokerId).is('done_at', null).not('due_date', 'is', null).gte('due_date', fk).lt('due_date', tk).limit(500),
    ]);
    if (id !== reqId.current) return;
    if (a.error || c.error || tk2.error) { setLoadErr('Could not load your calendar. Check your connection and try again.'); return; }
    const out: CalItem[] = [];
    (a.data || []).forEach((r: any) => {
      const s = new Date(r.starts_at);
      out.push({ id: `e:${r.id}`, src: 'event', kind: 'meeting', title: r.title, start: s, end: new Date(s.getTime() + (r.duration_minutes || 30) * 60000), allDay: false, status: r.done_at ? 'done' : null, assignedTo: null, address: KINDS.find(([v]) => v === r.kind)?.[1] || null, lat: null, lng: null, who: null, phone: null, notes: r.notes, propertyId: null, enquiryId: null, valuationId: null, email: null, seriesId: null, recurrence: null, ...NO });
    });
    const deadline = (key: string, title: string, d: string, caseId: string) => {
      const s = day(d);
      if (s < startOfDay(from) || s >= to) return;
      out.push({ id: `o:${key}`, src: 'offer', kind: 'deadline', title, start: s, end: addDays(s, 1), allDay: true, status: null, assignedTo: null, address: null, lat: null, lng: null, who: null, phone: null, notes: caseId, propertyId: null, enquiryId: null, valuationId: null, email: null, seriesId: null, recurrence: null, ...NO });
    };
    (c.data || []).forEach((r: any) => {
      if (r.target_date && r.stage !== 'completed') deadline(`t${r.id}`, `Target date: ${r.client_name}`, r.target_date, r.id);
      if (r.offer_expires && r.stage === 'offer') deadline(`x${r.id}`, `Offer expires: ${r.client_name}`, r.offer_expires, r.id);
      if (r.product_end_date && r.stage === 'completed') deadline(`p${r.id}`, `Deal ends: ${r.client_name}`, r.product_end_date, r.id);
    });
    setItems(out);
    setTasks((tk2.data || []).map((t: any) => ({ id: t.id, title: t.title, due_date: t.due_date, assigned_to: null })));
    setRange({ from, to });
  }, [sb, brokerId]);

  useEffect(() => {
    if (!days.length) return;
    const first = startOfDay(days[0]), last = addDays(startOfDay(days[days.length - 1]), 1);
    if (range && first >= range.from && last <= range.to) return;
    load(addDays(first, -21), addDays(last, 45));
  }, [days, range, load]);
  const reload = useCallback(() => { if (range) load(range.from, range.to); }, [range, load]);

  const clashes = useMemo(() => findClashes(items.map((i) => ({ ...i, assignedTo: i.src === 'event' ? 'me' : i.assignedTo }))), [items]);
  const inView = useMemo(() => {
    if (!days.length) return [] as CalItem[];
    const a = startOfDay(days[0]).getTime(), b = addDays(startOfDay(days[days.length - 1]), 1).getTime();
    return items.filter((i) => i.start.getTime() >= a && i.start.getTime() < b);
  }, [items, days]);
  const [startHour, endHour] = useMemo(() => {
    let lo = 8, hi = 19;
    for (const i of inView) { if (i.allDay) continue; lo = Math.min(lo, i.start.getHours()); hi = Math.max(hi, Math.min(24, i.end.getHours() + (i.end.getMinutes() ? 1 : 0))); }
    return [lo, hi];
  }, [inView]);

  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(''), 4000); };
  const onMoveItem = useCallback(async (it: CalItem, ns: Date, ne: Date) => {
    if (it.src !== 'event') return;
    setItems((cur) => cur.map((x) => (x.id === it.id ? { ...x, start: ns, end: ne } : x)));
    const { error } = await sb.from('broker_appointments').update({ starts_at: ns.toISOString(), duration_minutes: Math.max(5, Math.round((ne.getTime() - ns.getTime()) / 60000)) }).eq('id', it.id.slice(2));
    if (error) say('That move did not save, so it went back.');
    reload();
  }, [sb, reload]);
  const onToggleTask = useCallback(async (t: CalTask) => {
    setTasks((cur) => cur.filter((x) => x.id !== t.id));
    const { error } = await sb.from('broker_tasks').update({ done_at: new Date().toISOString() }).eq('id', t.id);
    if (error) { say('That did not save.'); reload(); }
  }, [sb, reload]);

  if (!now || !anchor) return <div className="flex h-[60vh] items-center justify-center text-sm text-[var(--ag-muted)]">Loading your calendar…</div>;

  const step = (dir: 1 | -1) => setAnchor(view === 'month' ? addMonths(anchor, dir) : addDays(anchor, dir * (view === 'week' ? 7 : view === 'agenda' ? 30 : 1)));
  const first = days[0], last = days[days.length - 1];
  const title = view === 'agenda' ? `From ${anchor.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : view === 'day' ? anchor.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : view === 'month' ? anchor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : first.getMonth() === last.getMonth() ? `${first.getDate()} to ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`
    : `${first.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} to ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const roundedNow = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1, 0);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--ag-rule)] bg-[var(--ag-field)]" style={{ height: 'calc(100dvh - 200px)', minHeight: 520 }}>
      <div className="flex h-full flex-col text-[var(--ag-ink)]">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--ag-rule)] px-3 py-2">
          <h2 className="mr-1 whitespace-nowrap text-[17px] font-bold tracking-tight">{title}</h2>
          {view === 'week' && <span className="rounded-[3px] bg-[var(--ag-wash)] px-2 py-0.5 text-xs text-[var(--ag-muted)]">Week {isoWeek(first)}</span>}
          <button type="button" aria-label="Previous" onClick={() => step(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--ag-rule)] hover:bg-[var(--ag-wash)]"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => setAnchor(startOfDay(now))} className={ghostBtn}>Today</button>
          <button type="button" aria-label="Next" onClick={() => step(1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--ag-rule)] hover:bg-[var(--ag-wash)]"><ChevronRight className="h-4 w-4" /></button>
          <div className="ml-1 flex rounded-lg bg-[var(--ag-wash)] p-0.5" role="group" aria-label="View">
            {(['day', 'week', 'month', 'agenda'] as View[]).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`${seg} capitalize ${view === v ? 'bg-[var(--ag-field)] font-semibold shadow-sm' : 'text-[var(--ag-muted)]'}`}>{v}</button>
            ))}
          </div>
          <button type="button" onClick={() => setNd(roundedNow)} className="ml-auto rounded-lg bg-[var(--ag-action)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ag-on-action)]">New appointment</button>
        </div>
        {loadErr && <div role="alert" className="flex items-center justify-between bg-[#FBE6E2] px-3 py-2 text-sm text-[#8d2a1a]"><span>{loadErr}</span><button type="button" className="font-semibold underline" onClick={() => (range ? load(range.from, range.to) : setRange(null))}>Try again</button></div>}
        <div className="flex min-h-0 flex-1 flex-col overflow-x-auto">
          <div className={`flex min-h-0 flex-1 flex-col ${view === 'week' ? 'min-w-[760px]' : ''}`}>
            {view === 'agenda' ? (
              <AgendaView days={days} items={items.filter((i) => i.start >= startOfDay(anchor) && i.start < addDays(startOfDay(anchor), 31))} tasks={tasks} now={now} people={NOPEOPLE} clashes={clashes} onSelect={(it, rect) => setSel({ item: it, rect })} onToggleTask={onToggleTask} />
            ) : view === 'month' ? (
              <MonthGrid anchor={anchor} days={days} items={items} now={now} people={NOPEOPLE} onDay={(d) => { setAnchor(startOfDay(d)); setView('day'); }} onSelect={(it, rect) => setSel({ item: it, rect })} />
            ) : (
              <TimeGrid days={days} items={inView} tasks={tasks} startHour={startHour} endHour={endHour} hops={[]} people={NOPEOPLE} clashes={clashes} now={now} selectedId={sel?.item.id || null} onSelect={(it, rect) => setSel({ item: it, rect })} onSlot={(d) => setNd(d)} onOpenTasks={() => { window.location.href = '/broker/today'; }} onToggleTask={onToggleTask} onMoveItem={onMoveItem} />
            )}
          </div>
        </div>
      </div>
      {sel && <BrokerPopover item={sel.item} rect={sel.rect} onClose={() => setSel(null)} onChanged={() => { setSel(null); reload(); }} />}
      {nd && <NewAppointment brokerId={brokerId} start={nd} cases={cases} onClose={() => setNd(null)} onSaved={() => { setNd(null); reload(); }} />}
      {flash && <div role="status" className="fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-[#12171C] px-4 py-3 text-sm text-white shadow-2xl">{flash}</div>}
    </div>
  );
}

function BrokerPopover({ item, rect, onClose, onChanged }: { item: CalItem; rect: DOMRect; onClose: () => void; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [moving, setMoving] = useState(false);
  const [when, setWhen] = useState(toLocalInput(item.start));
  const raw = item.id.slice(2);
  const isAppt = item.src === 'event';
  const W = 300;
  const vw = window.innerWidth, vh = window.innerHeight;
  let left = rect.right + 10;
  if (left + W > vw - 8) left = Math.max(8, rect.left - W - 10);
  if (left < 8) left = Math.max(8, Math.min(vw - W - 8, rect.left));
  const top = Math.max(8, Math.min(rect.top - 8, vh - 300));
  const sb = createSupabaseBrowserClient();
  const run = async (fn: () => PromiseLike<{ error: any }>) => { setBusy(true); setErr(''); const { error } = await fn(); setBusy(false); if (error) setErr('That did not save. Try again.'); else onChanged(); };
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden />
      <div role="dialog" aria-label={item.title} className="fixed z-50 rounded-xl border border-[var(--ag-rule)] bg-[var(--ag-field)] p-4 text-sm shadow-2xl" style={{ left, top, width: W }}>
        <button type="button" aria-label="Close" onClick={onClose} className="absolute right-2 top-2 rounded p-1 hover:bg-[var(--ag-wash)]"><X className="h-4 w-4" /></button>
        <b className="block pr-6 text-[15px]">{item.title}</b>
        <p className="mt-1 text-[var(--ag-muted)]">{item.allDay ? item.start.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : `${item.start.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} to ${item.end.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}{item.address ? ` · ${item.address}` : ''}</p>
        {item.notes && isAppt && <p className="mt-2 whitespace-pre-line">{item.notes}</p>}
        {!isAppt && <p className="mt-3"><Link href="/broker/cases" className="font-semibold text-[var(--ag-action)] underline">Open cases</Link></p>}
        {isAppt && (
          <div className="mt-3 space-y-2">
            {moving ? (
              <div className="flex gap-2"><input type="datetime-local" className={field} value={when} onChange={(e) => setWhen(e.target.value)} aria-label="New time" /><button type="button" disabled={busy || !when} onClick={() => run(() => { const len = item.end.getTime() - item.start.getTime(); const s = new Date(when); return sb.from('broker_appointments').update({ starts_at: s.toISOString(), duration_minutes: Math.round(len / 60000) }).eq('id', raw); })} className="rounded-md bg-[var(--ag-action)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ag-on-action)] disabled:opacity-50">Save</button></div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={() => run(() => sb.from('broker_appointments').update({ done_at: item.status === 'done' ? null : new Date().toISOString() }).eq('id', raw))} className="rounded-md border border-[var(--ag-rule)] px-3 py-1.5 text-[13px] font-semibold hover:bg-[var(--ag-wash)] disabled:opacity-50">{item.status === 'done' ? 'Mark not done' : 'Mark done'}</button>
                <button type="button" onClick={() => setMoving(true)} className="rounded-md border border-[var(--ag-rule)] px-3 py-1.5 text-[13px] font-semibold hover:bg-[var(--ag-wash)]">Move</button>
                <button type="button" disabled={busy} onClick={() => confirm('Delete this appointment?') && run(() => sb.from('broker_appointments').delete().eq('id', raw))} className="rounded-md border border-[var(--ag-rule)] px-3 py-1.5 text-[13px] font-semibold text-[#B3361F] hover:bg-[var(--ag-wash)] disabled:opacity-50">Delete</button>
              </div>
            )}
          </div>
        )}
        {err && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{err}</p>}
      </div>
    </>
  );
}

function NewAppointment({ brokerId, start, cases, onClose, onSaved }: { brokerId: string; start: Date; cases: { id: string; client_name: string }[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ title: '', kind: 'call', at: toLocalInput(start), mins: '30', caseId: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim() || !f.at) return;
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().from('broker_appointments').insert({ broker_id: brokerId, title: f.title.trim(), kind: f.kind, starts_at: new Date(f.at).toISOString(), duration_minutes: parseInt(f.mins, 10) || 30, case_id: f.caseId || null, notes: f.notes.trim() || null });
    setBusy(false);
    if (error) setErr('Could not save that appointment.'); else onSaved();
  };
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="New appointment" className="w-full max-w-md space-y-3 rounded-xl bg-[var(--ag-field)] p-5 text-sm shadow-2xl">
        <div className="flex items-center justify-between"><b className="text-base">New appointment</b><button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 hover:bg-[var(--ag-wash)]"><X className="h-4 w-4" /></button></div>
        <label className="block text-xs font-semibold text-[var(--ag-muted)]">What<input autoFocus className={`${field} mt-1`} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Fact-find call with Priya" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-semibold text-[var(--ag-muted)]">Type<select className={`${field} mt-1`} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="text-xs font-semibold text-[var(--ag-muted)]">Minutes<input inputMode="numeric" className={`${field} mt-1`} value={f.mins} onChange={(e) => setF({ ...f, mins: e.target.value })} /></label>
        </div>
        <label className="block text-xs font-semibold text-[var(--ag-muted)]">When<input type="datetime-local" className={`${field} mt-1`} value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} /></label>
        <label className="block text-xs font-semibold text-[var(--ag-muted)]">Case (optional)<select className={`${field} mt-1`} value={f.caseId} onChange={(e) => setF({ ...f, caseId: e.target.value })}><option value="">None</option>{cases.map((c) => <option key={c.id} value={c.id}>{c.client_name}</option>)}</select></label>
        <label className="block text-xs font-semibold text-[var(--ag-muted)]">Notes<textarea rows={2} className={`${field} mt-1`} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
        {err && <p role="alert" className="text-xs font-semibold text-red-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-md border border-[var(--ag-rule)] px-4 py-2 text-[13px] font-semibold">Cancel</button><button type="submit" disabled={busy || !f.title.trim()} className="rounded-md bg-[var(--ag-action)] px-4 py-2 text-[13px] font-semibold text-[var(--ag-on-action)] disabled:opacity-50">Save</button></div>
      </form>
    </div>
  );
}
