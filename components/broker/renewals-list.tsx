'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { daysUntil, fmtDate } from '@/lib/broker-ws';

type R = { id: string; client_name: string; client_email: string | null; client_phone: string | null; lender: string | null; product_end_date: string | null };

export function RenewalsList({ brokerId, rows: initial }: { brokerId: string; rows: R[] }) {
  const sb = () => createSupabaseBrowserClient();
  const [rows, setRows] = useState(initial);
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState('');
  const setDate = async (r: R, v: string) => {
    setRows((c) => c.map((x) => (x.id === r.id ? { ...x, product_end_date: v || null } : x)).sort((a, b) => (a.product_end_date || '9999').localeCompare(b.product_end_date || '9999')));
    const { error } = await sb().from('broker_cases').update({ product_end_date: v || null, updated_at: new Date().toISOString() }).eq('id', r.id);
    if (error) setErr('That did not save.');
  };
  const addTask = async (r: R) => {
    const due = r.product_end_date ? new Date(new Date(r.product_end_date + 'T00:00:00').getTime() - 56 * 86400000) : new Date();
    const key = due.getTime() < Date.now() ? new Date() : due;
    const { error } = await sb().from('broker_tasks').insert({ broker_id: brokerId, case_id: r.id, title: `Call ${r.client_name} about their deal ending`, due_date: key.toISOString().slice(0, 10) });
    if (error) return setErr('Could not add the task.');
    setAdded((a) => ({ ...a, [r.id]: true }));
  };
  const chip = (d: number) => d < 0 ? ['bg-red-100 text-red-800', 'Ended'] : d <= 60 ? ['bg-amber-100 text-amber-900', `${Math.ceil(d / 7)} weeks`] : ['bg-slate-100 text-slate-700', `${Math.round(d / 30)} months`];
  if (rows.length === 0) return <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">No completed cases yet. When you complete a case, add the date its deal ends and it shows up here.</p>;
  return (
    <div>
      {err && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{err}</p>}
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {rows.map((r) => {
          const d = r.product_end_date ? daysUntil(r.product_end_date) : null;
          const c = d != null ? chip(d) : null;
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-3 py-3 text-sm">
              <div className="min-w-[180px] flex-1"><b className="text-slate-900">{r.client_name}</b><div className="text-xs text-slate-500">{[r.lender, r.client_email, r.client_phone].filter(Boolean).join(' · ') || 'No contact details'}</div></div>
              <label className="text-xs font-semibold text-slate-600">Deal ends<input type="date" className="ml-2 rounded-md border border-slate-300 px-2 py-1 text-sm" defaultValue={r.product_end_date || ''} onBlur={(e) => e.target.value !== (r.product_end_date || '') && setDate(r, e.target.value)} /></label>
              {c ? <span className={`rounded-[3px] px-1.5 py-0.5 text-[11px] font-semibold ${c[0]}`}>{c[1]}</span> : <span className="text-xs text-slate-500">No date</span>}
              <button type="button" disabled={added[r.id] || !r.product_end_date} onClick={() => addTask(r)} className="text-xs font-semibold text-[#124E50] underline disabled:text-slate-400 disabled:no-underline">{added[r.id] ? 'Task added' : 'Add a reminder task'}</button>
            </li>
          );
        })}
      </ul>
      {r0(rows)}
    </div>
  );
}
function r0(rows: R[]) { return rows.some((r) => r.product_end_date) ? <p className="mt-3 text-xs text-slate-500">A reminder task is due 8 weeks before the deal ends. Only you see this list.</p> : null; }
