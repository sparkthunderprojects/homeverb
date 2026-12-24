'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { KINDS, fmtTime } from '@/lib/broker-ws';

type Appt = { id: string; title: string; kind: string; starts_at: string; duration_minutes: number; notes: string | null; done_at: string | null; case_id: string | null };
const field = 'w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm';
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });

export function AppointmentsList({ brokerId, appts: initial, cases }: { brokerId: string; appts: Appt[]; cases: { id: string; client_name: string }[] }) {
  const sb = () => createSupabaseBrowserClient();
  const [rows, setRows] = useState(initial);
  const [err, setErr] = useState('');
  const [f, setF] = useState({ title: '', kind: 'call', at: '', mins: '30', caseId: '' });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim() || !f.at) return;
    const { data, error } = await sb().from('broker_appointments').insert({ broker_id: brokerId, title: f.title.trim(), kind: f.kind, starts_at: new Date(f.at).toISOString(), duration_minutes: parseInt(f.mins, 10) || 30, case_id: f.caseId || null }).select('*').single();
    if (error || !data) return setErr('Could not add that appointment.');
    setRows([...rows, data as Appt].sort((a, b) => a.starts_at.localeCompare(b.starts_at))); setF({ ...f, title: '', at: '' }); setErr('');
  };
  const done = async (a: Appt) => {
    const when = a.done_at ? null : new Date().toISOString();
    setRows((r) => r.map((x) => (x.id === a.id ? { ...x, done_at: when } : x)));
    const { error } = await sb().from('broker_appointments').update({ done_at: when }).eq('id', a.id);
    if (error) setErr('That did not save.');
  };
  const del = async (a: Appt) => {
    if (!confirm('Delete this appointment?')) return;
    const { error } = await sb().from('broker_appointments').delete().eq('id', a.id);
    if (error) return setErr('Could not delete it.');
    setRows((r) => r.filter((x) => x.id !== a.id));
  };
  const days: [string, Appt[]][] = [];
  rows.forEach((a) => { const d = dayLabel(a.starts_at); const last = days[days.length - 1]; if (last && last[0] === d) last[1].push(a); else days.push([d, [a]]); });
  const kindLabel = (k: string) => KINDS.find(([v]) => v === k)?.[1] || k;

  return (
    <div>
      <form onSubmit={add} className="mb-6 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-6" aria-label="Add an appointment">
        <label className="text-xs font-semibold text-slate-600 sm:col-span-2">What<input className={`${field} mt-1`} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Fact-find call with Priya" /></label>
        <label className="text-xs font-semibold text-slate-600">Type<select className={`${field} mt-1`} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">When<input type="datetime-local" className={`${field} mt-1`} value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Minutes<input inputMode="numeric" className={`${field} mt-1`} value={f.mins} onChange={(e) => setF({ ...f, mins: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Case (optional)<select className={`${field} mt-1`} value={f.caseId} onChange={(e) => setF({ ...f, caseId: e.target.value })}><option value="">None</option>{cases.map((c) => <option key={c.id} value={c.id}>{c.client_name}</option>)}</select></label>
        <div className="sm:col-span-6"><button type="submit" disabled={!f.title.trim() || !f.at} className="rounded-md bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Add appointment</button></div>
      </form>
      {err && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{err}</p>}
      {days.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">Nothing booked in the next 60 days.</p> : days.map(([d, list]) => (
        <section key={d} className="mb-5" aria-label={d}>
          <h2 className="mb-1.5 text-sm font-semibold text-slate-800">{d}</h2>
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {list.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <span className="w-14 shrink-0 font-semibold tabular-nums">{fmtTime(a.starts_at)}</span>
                <span className={`min-w-0 flex-1 ${a.done_at ? 'text-slate-400 line-through' : ''}`}>{a.title}<span className="ml-2 text-xs text-slate-500">{kindLabel(a.kind)} · {a.duration_minutes} min</span></span>
                <button type="button" onClick={() => done(a)} className="text-xs font-semibold text-[#124E50] underline">{a.done_at ? 'Undo' : 'Mark done'}</button>
                <button type="button" onClick={() => del(a)} className="text-xs font-semibold text-slate-500 hover:text-red-700">Delete</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-xs text-slate-500">This is a simple list of your appointments. A full week and month calendar is not built for brokers yet.</p>
    </div>
  );
}
