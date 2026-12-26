'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { dateKey } from '@/lib/agent-calendar';

type Row = { id: string; property_id: string | null; property_label: string; item: string; label: string | null; due_on: string; note: string | null; done_at: string | null };
type Prop = { id: string; label: string };
const ITEMS: [string, string][] = [['gas_safety', 'Gas safety record'], ['electrical', 'Electrical safety report'], ['epc', 'EPC'], ['smoke_co', 'Smoke and CO alarm check'], ['deposit', 'Deposit date'], ['tenancy_end', 'Tenancy end or renewal'], ['other', 'Other']];
const nameOf = (k: string) => ITEMS.find((i) => i[0] === k)?.[1] || k;
const field = 'rounded-[3px] border border-slate-300 bg-white px-2.5 py-2 text-sm';
const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function LettingsManager({ agencyId, props }: { agencyId: string; props: Prop[] }) {
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [today, setToday] = useState('');
  const [propId, setPropId] = useState('');
  const [text, setText] = useState('');
  const [item, setItem] = useState('gas_safety');
  const [due, setDue] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [showDone, setShowDone] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await sb.from('lettings_compliance').select('id, property_id, property_label, item, label, due_on, note, done_at').eq('agency_id', agencyId).order('due_on', { ascending: true }).limit(1000);
    if (error) return setErr('Could not load your dates. Refresh to try again.');
    setRows((data as Row[]) || []);
  }, [sb, agencyId]);
  useEffect(() => { setToday(dateKey(new Date())); load(); }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = propId ? props.find((p) => p.id === propId)?.label || text : text.trim();
    if (!label || !due) return setErr('Choose a property (or type an address) and a date.');
    setBusy(true); setErr('');
    const { error } = await sb.from('lettings_compliance').insert({ agency_id: agencyId, property_id: propId || null, property_label: label, item, due_on: due, note: note.trim() || null });
    setBusy(false);
    if (error) return setErr('That did not save. Please try again.');
    setDue(''); setNote(''); setText(''); setPropId(''); load();
  };
  const toggle = async (r: Row) => {
    const v = r.done_at ? null : new Date().toISOString();
    setRows((c) => (c || []).map((x) => (x.id === r.id ? { ...x, done_at: v } : x)));
    const { error } = await sb.from('lettings_compliance').update({ done_at: v }).eq('id', r.id);
    if (error) { setErr('That did not save.'); load(); }
  };
  const remove = async (r: Row) => {
    if (!confirm('Delete this date?')) return;
    setRows((c) => (c || []).filter((x) => x.id !== r.id));
    const { error } = await sb.from('lettings_compliance').delete().eq('id', r.id);
    if (error) { setErr('That did not delete.'); load(); }
  };

  const open = (rows || []).filter((r) => !r.done_at);
  const soon = today ? dateKey(new Date(Date.now() + 30 * 86400000)) : '';
  const groups: [string, Row[]][] = [
    ['Overdue', open.filter((r) => r.due_on < today)],
    ['Next 30 days', open.filter((r) => r.due_on >= today && r.due_on <= soon)],
    ['Later', open.filter((r) => r.due_on > soon)],
  ];
  const done = (rows || []).filter((r) => r.done_at);
  const line = (r: Row) => (
    <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t py-2.5 text-sm ag-rule">
      <label className="flex min-w-0 flex-1 items-start gap-2.5">
        <input type="checkbox" checked={!!r.done_at} onChange={() => toggle(r)} className="mt-1" aria-label="Done" />
        <span className={r.done_at ? 'text-slate-400 line-through' : ''}><span className="font-medium text-slate-900">{nameOf(r.item)}</span> <span className="text-slate-600">at {r.property_label}</span>{r.note && <span className="block text-xs text-slate-500">{r.note}</span>}</span>
      </label>
      <span className="flex items-center gap-3"><span className={`text-xs font-semibold ${!r.done_at && r.due_on < today ? 'text-red-700' : 'text-slate-600'}`}>{fmt(r.due_on)}</span><button type="button" onClick={() => remove(r)} className="text-xs text-slate-500 underline">Delete</button></span>
    </li>
  );
  return (
    <div>
      <form onSubmit={add} className="mb-8 grid gap-3 border-y py-4 ag-rule sm:grid-cols-6">
        <label className="text-xs text-slate-600 sm:col-span-2">Property<select value={propId} onChange={(e) => setPropId(e.target.value)} className={`${field} mt-1 w-full`}><option value="">Not on Homeverb, type below</option>{props.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
        {!propId && <label className="text-xs text-slate-600 sm:col-span-2">Address<input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} className={`${field} mt-1 w-full`} /></label>}
        <label className="text-xs text-slate-600">What<select value={item} onChange={(e) => setItem(e.target.value)} className={`${field} mt-1 w-full`}>{ITEMS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="text-xs text-slate-600">Due date<input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={`${field} mt-1 w-full`} /></label>
        <label className="text-xs text-slate-600 sm:col-span-4">Note (optional)<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={`${field} mt-1 w-full`} /></label>
        <div className="flex items-end"><button type="submit" disabled={busy} className="ag-btn px-4 py-2 text-sm">{busy ? 'Saving...' : 'Add date'}</button></div>
      </form>
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      {rows === null ? <p className="text-sm text-slate-500">Loading...</p> : open.length === 0 ? <p className="text-sm text-slate-500">No dates added yet. Add the next date for each let and this page will show what is coming up.</p> : groups.filter(([, l]) => l.length).map(([t, l]) => (
        <section key={t} className="mb-6"><h2 className="mb-1 ag-display text-xl font-semibold text-slate-900">{t} <span className="text-sm font-normal text-slate-500">{l.length}</span></h2><ul>{l.map(line)}</ul></section>
      ))}
      {done.length > 0 && <div><button type="button" onClick={() => setShowDone((v) => !v)} className="text-sm text-slate-600 underline">{showDone ? 'Hide' : 'Show'} {done.length} done</button>{showDone && <ul className="mt-2">{done.map(line)}</ul>}</div>}
    </div>
  );
}
