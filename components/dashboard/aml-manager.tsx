'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type Aml = { id: string; client_name: string; client_email: string | null; role: string; id_seen: boolean; address_seen: boolean; funds_checked: boolean; aml_done: boolean; checked_on: string | null; notes: string | null };
const TICKS: [keyof Aml, string][] = [['id_seen', 'Photo ID seen'], ['address_seen', 'Proof of address seen'], ['funds_checked', 'Source of funds checked'], ['aml_done', 'AML check done']];
const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-2 py-1.5 text-sm';

export function AmlManager({ agencyId, rows: initial }: { agencyId: string; rows: Aml[] }) {
  const sb = () => createSupabaseBrowserClient();
  const [rows, setRows] = useState(initial);
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [role, setRole] = useState('buyer');
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const { data, error } = await sb().from('aml_checks').insert({ agency_id: agencyId, client_name: name.trim(), client_email: email.trim().toLowerCase() || null, role }).select('*').single();
    if (error || !data) return setErr('Could not add that client.');
    setRows([data as Aml, ...rows]); setName(''); setEmail(''); setErr('');
  };
  const patch = async (id: string, p: Partial<Aml>) => {
    const next = { ...p, ...(p.aml_done ? { checked_on: new Date().toISOString().slice(0, 10) } : {}) };
    setRows((c) => c.map((r) => (r.id === id ? { ...r, ...next } : r)));
    const { error } = await sb().from('aml_checks').update({ ...next, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) setErr('That did not save. Refresh and try again.');
  };
  const del = async (id: string) => {
    if (!confirm('Delete this record?')) return;
    const { error } = await sb().from('aml_checks').delete().eq('id', id);
    if (error) return setErr('Could not delete it.');
    setRows((c) => c.filter((r) => r.id !== id));
  };
  const shown = rows.filter((r) => !q.trim() || `${r.client_name} ${r.client_email || ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  const complete = (r: Aml) => TICKS.every(([k]) => r[k]);

  return (
    <div>
      <p className="mb-5 max-w-2xl rounded-[3px] border border-slate-300 bg-white p-3 text-sm text-slate-700">This is your own record of the checks your firm has done. Homeverb does not check anyone&apos;s identity, run AML checks or store ID documents, and this page is not legal advice. Your compliance lead decides what your firm needs for each client.</p>
      <form onSubmit={add} className="mb-5 flex flex-wrap items-end gap-2 rounded-[3px] border border-slate-200 bg-white p-3" aria-label="Add a client">
        <label className="min-w-[180px] flex-1 text-xs font-semibold text-slate-600">Client name<input className={`${field} mt-1`} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="min-w-[200px] flex-1 text-xs font-semibold text-slate-600">Email (used to match their offers)<input type="email" className={`${field} mt-1`} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="text-xs font-semibold text-slate-600">Role<select className={`${field} mt-1`} value={role} onChange={(e) => setRole(e.target.value)}><option value="buyer">Buyer</option><option value="seller">Seller</option></select></label>
        <button type="submit" disabled={!name.trim()} className="rounded-[3px] bg-[#124E50] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Add client</button>
      </form>
      {err && <p role="alert" className="mb-3 text-sm font-semibold text-red-700">{err}</p>}
      {rows.length > 4 && <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients" aria-label="Search clients" className={`${field} mb-3 max-w-xs`} />}
      {rows.length === 0 ? <p className="rounded-[3px] border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">No clients yet. Add a buyer or seller to start their checklist.</p> : (
        <ul className="divide-y divide-slate-200 rounded-[3px] border border-slate-200 bg-white">
          {shown.map((r) => (
            <li key={r.id} className="p-3 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p><b className="text-slate-900">{r.client_name}</b> <span className="text-xs text-slate-500">{r.role === 'seller' ? 'Seller' : 'Buyer'}{r.client_email ? ` · ${r.client_email}` : ''}</span></p>
                <span className={`rounded-[3px] px-1.5 py-0.5 text-[11px] font-semibold ${complete(r) ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>{complete(r) ? `All four done${r.checked_on ? ` ${new Date(r.checked_on).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}` : `${TICKS.filter(([k]) => r[k]).length} of 4 done`}</span>
              </div>
              <div className="mt-2 grid gap-1 sm:grid-cols-4">
                {TICKS.map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!r[k]} onChange={(e) => patch(r.id, { [k]: e.target.checked } as any)} className="accent-[#124E50]" />{l}</label>)}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input className={`${field} flex-1`} defaultValue={r.notes || ''} placeholder="Notes, for example where the documents are kept" onBlur={(e) => patch(r.id, { notes: e.target.value.trim() || null })} aria-label="Notes" />
                <button type="button" onClick={() => del(r.id)} className="text-xs font-semibold text-slate-500 hover:text-red-700">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
