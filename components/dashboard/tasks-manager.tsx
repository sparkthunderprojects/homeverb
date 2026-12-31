'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { SlideOut, useNewLook } from '@/components/agents/slide-out';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { dateKey } from '@/lib/agent-calendar';

type Task = { id: string; title: string; notes: string | null; due_date: string | null; done_at: string | null; assigned_to: string | null };
type Person = { id: string; name: string };
const field = 'rounded-[3px] border border-slate-300 bg-white px-2.5 py-2 text-sm';

export function TasksManager({ agencyId, people }: { agencyId: string; people: Person[] }) {
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [today, setToday] = useState('');
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [who, setWho] = useState('');
  const [showDone, setShowDone] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const look = useNewLook();
  const [sel, setSel] = useState<Task | null>(null);
  const [ed, setEd] = useState({ title: '', notes: '', due: '', who: '' });
  const openTask = (t: Task) => { setEd({ title: t.title, notes: t.notes || '', due: t.due_date || '', who: t.assigned_to || '' }); setSel(t); };
  const saveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sel || !ed.title.trim()) return;
    setErr('');
    const { error } = await sb.from('agent_tasks').update({ title: ed.title.trim().slice(0, 200), notes: ed.notes.trim() || null, due_date: ed.due || null, assigned_to: ed.who || null }).eq('id', sel.id);
    if (error) return setErr('That did not save. Please try again.');
    setSel(null); load();
  };

  const load = useCallback(async () => {
    const { data, error } = await sb.from('agent_tasks').select('id, title, notes, due_date, done_at, assigned_to').eq('agency_id', agencyId).order('due_date', { ascending: true, nullsFirst: false }).limit(500);
    if (error) return setErr('Could not load your tasks. Refresh to try again.');
    setTasks((data as Task[]) || []);
  }, [sb, agencyId]);
  useEffect(() => { setToday(dateKey(new Date())); load(); }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true); setErr('');
    const { error } = await sb.from('agent_tasks').insert({ agency_id: agencyId, title: title.trim(), due_date: due || null, assigned_to: who || null });
    setBusy(false);
    if (error) return setErr('That did not save. Please try again.');
    setTitle(''); setDue(''); load();
  };
  const toggle = async (t: Task) => {
    setTasks((cur) => (cur || []).map((x) => (x.id === t.id ? { ...x, done_at: t.done_at ? null : new Date().toISOString() } : x)));
    const { error } = await sb.from('agent_tasks').update({ done_at: t.done_at ? null : new Date().toISOString() }).eq('id', t.id);
    if (error) { setErr('That did not save.'); load(); }
  };
  const remove = async (t: Task) => {
    if (!confirm('Delete this task?')) return;
    setTasks((cur) => (cur || []).filter((x) => x.id !== t.id));
    const { error } = await sb.from('agent_tasks').delete().eq('id', t.id);
    if (error) { setErr('That did not delete.'); load(); }
  };
  const setDueDate = async (t: Task, v: string) => {
    setTasks((cur) => (cur || []).map((x) => (x.id === t.id ? { ...x, due_date: v || null } : x)));
    const { error } = await sb.from('agent_tasks').update({ due_date: v || null }).eq('id', t.id);
    if (error) { setErr('That did not save.'); load(); }
  };

  const open = (tasks || []).filter((t) => !t.done_at);
  const done = (tasks || []).filter((t) => t.done_at);
  const groups: [string, Task[]][] = [
    ['Overdue', open.filter((t) => t.due_date && t.due_date < today)],
    ['Today', open.filter((t) => t.due_date === today)],
    ['Coming up', open.filter((t) => t.due_date && t.due_date > today)],
    ['No date', open.filter((t) => !t.due_date)],
  ];
  const name = (id: string | null) => people.find((p) => p.id === id)?.name;

  return (
    <div>
      <form onSubmit={add} className="flex flex-wrap items-end gap-2 rounded-[3px] border border-slate-200 bg-white p-3" aria-label="Add a task">
        <label className="min-w-[220px] flex-1 text-xs font-semibold text-slate-600">Task
          <input className={`${field} mt-1 w-full`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Chase the solicitor on 12 Oak Road" />
        </label>
        <label className="text-xs font-semibold text-slate-600">Due
          <input type="date" className={`${field} mt-1 block`} value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        <label className="text-xs font-semibold text-slate-600">For
          <select className={`${field} mt-1 block`} value={who} onChange={(e) => setWho(e.target.value)}><option value="">Anyone</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </label>
        <button type="submit" disabled={busy || !title.trim()} className="rounded-[3px] bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Add task</button>
      </form>
      {err && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{err}</p>}
      {tasks === null ? <p className="mt-6 text-sm text-slate-500">Loading…</p> : (
        <div className="mt-5 space-y-6">
          {open.length === 0 && <p className="rounded-[3px] border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">Nothing to do. Add a task above, for example a call back or a document to chase.</p>}
          {groups.map(([label, list]) => list.length > 0 && (
            <section key={label} aria-label={label}>
              <h2 className={`mb-1.5 text-sm font-semibold ${label === 'Overdue' ? 'text-red-700' : 'text-slate-700'}`}>{label} <span className="font-normal text-slate-500">({list.length})</span></h2>
              <ul className="divide-y divide-slate-200 rounded-[3px] border border-slate-200 bg-white">
                {list.map((t) => <Row key={t.id} t={t} who={name(t.assigned_to)} toggle={toggle} remove={remove} setDue={setDueDate} onOpen={look ? openTask : undefined} />)}
              </ul>
            </section>
          ))}
          {done.length > 0 && (
            <section aria-label="Done">
              <button type="button" onClick={() => setShowDone(!showDone)} className="text-sm font-semibold text-slate-700 underline underline-offset-2" aria-expanded={showDone}>{showDone ? 'Hide' : 'Show'} done ({done.length})</button>
              {showDone && <ul className="mt-2 divide-y divide-slate-200 rounded-[3px] border border-slate-200 bg-white">{done.map((t) => <Row key={t.id} t={t} who={name(t.assigned_to)} toggle={toggle} remove={remove} setDue={setDueDate} onOpen={look ? openTask : undefined} />)}</ul>}
            </section>
          )}
        </div>
      )}
      {look && (
        <SlideOut open={!!sel} onClose={() => setSel(null)} title="Task" subtitle={sel?.done_at ? 'Done' : 'To do'}>
          {sel && (
            <form onSubmit={saveTask} className="hv-so-taskform">
              <label>Task<input className="hv-so-in" value={ed.title} onChange={(e) => setEd({ ...ed, title: e.target.value })} maxLength={200} required /></label>
              <label>Notes<textarea className="hv-so-in" rows={4} value={ed.notes} onChange={(e) => setEd({ ...ed, notes: e.target.value })} maxLength={500} /></label>
              <label>Due<input type="date" className="hv-so-in" value={ed.due} onChange={(e) => setEd({ ...ed, due: e.target.value })} /></label>
              <label>For<select className="hv-so-in" value={ed.who} onChange={(e) => setEd({ ...ed, who: e.target.value })}><option value="">Anyone</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
              {err && <p role="alert" style={{ color: '#C4271C', fontSize: 13 }}>{err}</p>}
              <div style={{ display: 'flex', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                <button type="submit" className="hv-btn-blue" style={{ cursor: 'pointer' }}>Save</button>
                <button type="button" className="hv-btn-soft" style={{ cursor: 'pointer' }} onClick={() => { toggle(sel); setSel(null); }}>{sel.done_at ? 'Mark not done' : 'Mark done'}</button>
                <button type="button" className="hv-btn-soft" style={{ cursor: 'pointer', color: '#FF3B30', background: 'rgba(255,59,48,0.1)', marginLeft: 'auto' }} onClick={() => { remove(sel); setSel(null); }}>Delete</button>
              </div>
            </form>
          )}
        </SlideOut>
      )}
    </div>
  );
}

function Row({ t, who, toggle, remove, setDue, onOpen }: { t: Task; who?: string; toggle: (t: Task) => void; remove: (t: Task) => void; setDue: (t: Task, v: string) => void; onOpen?: (t: Task) => void }) {
  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <input type="checkbox" checked={!!t.done_at} onChange={() => toggle(t)} aria-label={`Mark "${t.title}" ${t.done_at ? 'not done' : 'done'}`} className="h-4 w-4 accent-[#124E50]" />
      {onOpen ? (
        <button type="button" onClick={() => onOpen(t)} aria-haspopup="dialog" className={`min-w-0 flex-1 text-left text-sm ${t.done_at ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{t.title}{who && <span className="ml-2 text-xs text-slate-500">{who}</span>}{t.notes && <span className="ml-2 text-xs text-slate-400">has notes</span>}</button>
      ) : <span className={`min-w-0 flex-1 text-sm ${t.done_at ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{t.title}{who && <span className="ml-2 text-xs text-slate-500">{who}</span>}</span>}
      <input type="date" value={t.due_date || ''} onChange={(e) => setDue(t, e.target.value)} aria-label={`Due date for ${t.title}`} className="rounded-[3px] border border-slate-200 bg-white px-1.5 py-1 text-xs" />
      <button type="button" onClick={() => remove(t)} className="text-xs font-semibold text-slate-500 hover:text-red-700">Delete</button>
    </li>
  );
}
