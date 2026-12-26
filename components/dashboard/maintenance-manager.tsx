'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type J = { id: string; property_id: string | null; property_label: string; issue: string; contractor: string | null; status: string; cost: number | null; landlord_note: string | null; due_on: string | null; done_at: string | null };
type Prop = { id: string; label: string };
const STATUS: [string, string][] = [['reported', 'Reported'], ['booked', 'Booked'], ['in_progress', 'In progress'], ['done', 'Done']];
const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-2.5 py-2 text-sm';
const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function MaintenanceManager({ agencyId, props }: { agencyId: string; props: Prop[] }) {
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [rows, setRows] = useState<J[] | null>(null);
  const [f, setF] = useState({ propId: '', text: '', issue: '', contractor: '', cost: '', due: '', note: '' });
  const [showDone, setShowDone] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await sb.from('maintenance_jobs').select('id, property_id, property_label, issue, contractor, status, cost, landlord_note, due_on, done_at').eq('agency_id', agencyId).order('created_at', { ascending: false }).limit(1000);
    if (error) return setErr('Could not load your jobs. Refresh to try again.');
    setRows((data as J[]) || []);
  }, [sb, agencyId]);
  useEffect(() => { load(); }, [load]);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = f.propId ? props.find((p) => p.id === f.propId)?.label || f.text : f.text.trim();
    if (!label || !f.issue.trim()) return setErr('Choose a property (or type an address) and describe the issue.');
    setBusy(true); setErr('');
    const cost = f.cost.trim() === '' ? null : Math.max(0, Math.round(Number(f.cost)));
    const { error } = await sb.from('maintenance_jobs').insert({ agency_id: agencyId, property_id: f.propId || null, property_label: label.slice(0, 200), issue: f.issue.trim(), contractor: f.contractor.trim() || null, cost: Number.isFinite(cost as number) ? cost : null, due_on: f.due || null, landlord_note: f.note.trim() || null });
    setBusy(false);
    if (error) return setErr('That did not save. Please try again.');
    setF({ propId: f.propId, text: f.text, issue: '', contractor: '', cost: '', due: '', note: '' }); load();
  };
  const update = async (j: J, patch: Partial<J>) => {
    setRows((l) => (l || []).map((x) => (x.id === j.id ? { ...x, ...patch } : x)));
    const { error } = await sb.from('maintenance_jobs').update(patch).eq('id', j.id);
    if (error) { setErr('That did not save.'); load(); }
  };
  const setStatus = (j: J, status: string) => update(j, { status, done_at: status === 'done' ? new Date().toISOString() : null });
  const remove = async (j: J) => {
    if (!confirm('Delete this job?')) return;
    setRows((l) => (l || []).filter((x) => x.id !== j.id));
    const { error } = await sb.from('maintenance_jobs').delete().eq('id', j.id);
    if (error) { setErr('That did not delete.'); load(); }
  };
  const t = today();
  const open = (rows || []).filter((j) => j.status !== 'done');
  const done = (rows || []).filter((j) => j.status === 'done');
  const line = (j: J) => (
    <li key={j.id} className="border-t py-3 text-sm ag-rule">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="font-semibold text-slate-900">{j.issue}</p><p className="text-xs text-slate-500">{j.property_label}{j.contractor ? ` · ${j.contractor}` : ''}{j.cost != null ? ` · £${j.cost.toLocaleString('en-GB')}` : ''}{j.due_on ? ` · ${j.status !== 'done' && j.due_on < t ? 'overdue, was due ' : 'due '}${fmt(j.due_on)}` : ''}</p></div>
        <select value={j.status} onChange={(e) => setStatus(j, e.target.value)} aria-label="Status" className="rounded-[3px] border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700">{STATUS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      <textarea defaultValue={j.landlord_note || ''} onBlur={(e) => e.target.value.trim() !== (j.landlord_note || '') && update(j, { landlord_note: e.target.value.trim() || null })} rows={1} maxLength={1000} placeholder="Note for the landlord (kept here, not sent)" className="mt-2 w-full rounded-[3px] border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-teal-600" />
      <p className="mt-1 text-xs"><button type="button" onClick={() => remove(j)} className="text-slate-500 underline">Delete</button></p>
    </li>
  );
  return (
    <div>
      <form onSubmit={add} className="mb-8 grid gap-3 border-y py-4 ag-rule sm:grid-cols-6">
        <label className="text-xs text-slate-600 sm:col-span-2">Property<select value={f.propId} onChange={(e) => setF({ ...f, propId: e.target.value })} className={`${field} mt-1`}><option value="">Not on Homeverb, type below</option>{props.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
        {!f.propId && <label className="text-xs text-slate-600 sm:col-span-2">Address<input value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} maxLength={200} className={`${field} mt-1`} /></label>}
        <label className="text-xs text-slate-600 sm:col-span-2">Issue<input value={f.issue} onChange={(e) => setF({ ...f, issue: e.target.value })} maxLength={200} placeholder="Leaking tap in kitchen" className={`${field} mt-1`} /></label>
        <label className="text-xs text-slate-600 sm:col-span-2">Contractor<input value={f.contractor} onChange={(e) => setF({ ...f, contractor: e.target.value })} maxLength={120} className={`${field} mt-1`} /></label>
        <label className="text-xs text-slate-600">Cost (£)<input type="number" min={0} value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} className={`${field} mt-1`} /></label>
        <label className="text-xs text-slate-600">Due<input type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} className={`${field} mt-1`} /></label>
        <div className="flex items-end"><button type="submit" disabled={busy} className="ag-btn w-full px-4 py-2 text-sm">{busy ? 'Saving...' : 'Add job'}</button></div>
      </form>
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      {rows === null ? <p className="text-sm text-slate-500">Loading...</p> : open.length === 0 ? <p className="text-sm text-slate-500">No open jobs. Add a repair or maintenance request to keep track of who is doing what.</p> : <ul>{open.map(line)}</ul>}
      {done.length > 0 && <div className="mt-4"><button type="button" onClick={() => setShowDone((v) => !v)} className="text-sm text-slate-600 underline">{showDone ? 'Hide' : 'Show'} {done.length} done</button>{showDone && <ul className="mt-2">{done.map(line)}</ul>}</div>}
    </div>
  );
}
