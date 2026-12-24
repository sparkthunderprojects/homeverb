'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type T = { id: string; title: string; due_date: string | null };

export function TaskList({ brokerId, tasks: initial, today }: { brokerId: string; tasks: T[]; today: string }) {
  const sb = () => createSupabaseBrowserClient();
  const [rows, setRows] = useState(initial);
  const [title, setTitle] = useState('');
  const [due, setDue] = useState(today);
  const [err, setErr] = useState('');
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const { data, error } = await sb().from('broker_tasks').insert({ broker_id: brokerId, title: title.trim(), due_date: due || null }).select('id,title,due_date').single();
    if (error || !data) return setErr('Could not add that task.');
    setRows([...rows, data as T]); setTitle(''); setErr('');
  };
  const tick = async (t: T) => {
    setRows((r) => r.filter((x) => x.id !== t.id));
    const { error } = await sb().from('broker_tasks').update({ done_at: new Date().toISOString() }).eq('id', t.id);
    if (error) { setRows((r) => [...r, t]); setErr('That did not save.'); }
  };
  return (
    <div>
      {err && <p role="alert" className="mb-2 text-sm font-semibold text-red-700">{err}</p>}
      {rows.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">No tasks due.</p> : (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {rows.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <input type="checkbox" aria-label={`Done: ${t.title}`} onChange={() => tick(t)} className="h-4 w-4 accent-[#124E50]" />
              <span className="min-w-0 flex-1">{t.title}</span>
              {t.due_date && t.due_date < today && <span className="rounded-[3px] bg-red-100 px-1.5 py-0.5 text-[11px] font-semibold text-red-800">Overdue</span>}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="mt-2 flex flex-wrap gap-2" aria-label="Add a task">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task" aria-label="Task" className="min-w-[200px] flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm" />
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" className="rounded-md border border-slate-300 px-2 py-1.5 text-sm" />
        <button type="submit" disabled={!title.trim()} className="rounded-md bg-[#124E50] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">Add</button>
      </form>
    </div>
  );
}
