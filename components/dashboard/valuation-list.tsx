'use client';

import { useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import { SlideOut, useNewLook } from '@/components/agents/slide-out';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type ValuationRow = { id: string; name: string; email: string; phone: string | null; address: string; postcode: string | null; property_type: string | null; bedrooms: number | null; message: string | null; reason?: string | null; status: string; agent_note: string | null; created_at: string; profile_id?: string | null; assignedTo?: string | null };
const STAGES = [['new', 'New'], ['contacted', 'Contacted'], ['booked', 'Valuation booked'], ['won', 'Instructed'], ['lost', 'Lost']] as const;

export function ValuationList({ rows: initial }: { rows: ValuationRow[] }) {
  const [rows, setRows] = useState(initial);
  const [filter, setFilter] = useState('all');
  const [err, setErr] = useState('');
  const set = async (id: string, status: string) => {
    setErr('');
    const { error } = await createSupabaseBrowserClient().from('valuation_requests').update({ status }).eq('id', id);
    if (error) return setErr('Could not update that request.');
    setRows((r) => r.map((x) => (x.id === id ? { ...x, status } : x)));
  };
  const note = async (id: string, v: string) => {
    const { error } = await createSupabaseBrowserClient().from('valuation_requests').update({ agent_note: v.trim() || null }).eq('id', id);
    if (error) setErr('Could not save that note.');
  };
  const look = useNewLook();
  const [sel, setSel] = useState<ValuationRow | null>(null);
  const valInner = (r: ValuationRow) => (
    <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{r.address}{r.postcode ? `, ${r.postcode}` : ''}</p>
                <p className="text-xs text-slate-500">{[r.property_type, r.bedrooms ? `${r.bedrooms} bed` : null].filter(Boolean).join(' · ')}{' · '}{new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
              </div>
              <select value={r.status} onChange={(e) => set(r.id, e.target.value)} aria-label="Stage" className="rounded-[3px] border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700">
                {STAGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
            {r.postcode && <p className="mt-1 text-xs print:hidden"><a href={`/dashboard/valuations/${r.id}/comparables`} className="font-semibold text-teal-700 hover:underline">Sold prices nearby (map)</a></p>}
            <p className="mt-2 text-slate-700">{r.name}{r.assignedTo ? <span className="text-slate-500"> · covered by {r.assignedTo}</span> : null}</p>
            <div className="mt-1 flex flex-wrap gap-4 text-xs">
              <a href={`mailto:${r.email}`} className="inline-flex items-center gap-1 font-semibold text-teal-700"><Mail className="h-3.5 w-3.5" />{r.email}</a>
              {r.phone && <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1 font-semibold text-teal-700"><Phone className="h-3.5 w-3.5" />{r.phone}</a>}
            </div>
            {r.reason && <p className="mt-2 text-xs text-slate-600">Reason given: {r.reason}</p>}
            {r.message && <p className="mt-2 rounded-[3px] bg-slate-50 p-2 text-xs text-slate-600">{r.message}</p>}
            <input defaultValue={r.agent_note || ''} onBlur={(e) => note(r.id, e.target.value)} placeholder="Private note" className="mt-2 w-full rounded-[3px] border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800" />
    </>
  );
  const shown = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  if (rows.length === 0) return <p className="rounded-[3px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">No valuation requests yet. Owners can request one from your public Homeverb agency page.</p>;
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2 text-xs font-semibold">
        <button type="button" onClick={() => setFilter('all')} className={`rounded-full border px-3 py-1 ${filter === 'all' ? 'border-[#124E50] bg-[#124E50] text-white' : 'border-slate-300 text-slate-600'}`}>All ({rows.length})</button>
        {STAGES.map(([k, l]) => <button key={k} type="button" onClick={() => setFilter(k)} className={`rounded-full border px-3 py-1 ${filter === k ? 'border-[#124E50] bg-[#124E50] text-white' : 'border-slate-300 text-slate-600'}`}>{l} ({rows.filter((r) => r.status === k).length})</button>)}
      </div>
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      <ul className="space-y-3">
        {shown.map((r) => (
          <li key={r.id} className={look ? '' : 'border-t py-4 ag-rule text-sm'}>
            {look ? (
              <button type="button" onClick={() => setSel(r)} aria-haspopup="dialog" className="hv-ofr">
                <b style={{ fontSize: 15 }}>{r.address}{r.postcode ? `, ${r.postcode}` : ''}</b>
                <span>{r.name}<small>{[r.property_type, r.bedrooms ? `${r.bedrooms} bed` : null].filter(Boolean).join(' · ')} · {new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</small></span>
                <span className="hv-pill">{STAGES.find((x) => x[0] === r.status)?.[1] || r.status}</span>
              </button>
            ) : valInner(r)}
          </li>
        ))}
      </ul>
      {look && (
        <SlideOut open={!!sel} onClose={() => setSel(null)} title={sel?.name || ''} subtitle={sel ? `${sel.address}${sel.postcode ? `, ${sel.postcode}` : ''}` : ''}
          footer={sel?.postcode ? <a href={`/dashboard/valuations/${sel.id}/comparables`} className="hv-btn-blue">Sold prices nearby (map)</a> : null}>
          {sel && <div className="hv-so-enq text-sm">{valInner(rows.find((x) => x.id === sel.id) || sel)}</div>}
        </SlideOut>
      )}
    </div>
  );
}
