'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type C = { id: string; kind: string; name: string; email: string | null; phone: string | null; notes: string | null };
const KINDS: [string, string][] = [['vendor', 'Vendor'], ['landlord', 'Landlord'], ['buyer', 'Buyer'], ['tenant', 'Tenant'], ['other', 'Other']];
const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-2.5 py-2 text-sm';

export function ContactsManager({ agencyId }: { agencyId: string }) {
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [rows, setRows] = useState<C[] | null>(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [f, setF] = useState({ kind: 'vendor', name: '', email: '', phone: '', notes: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await sb.from('agent_contacts').select('id, kind, name, email, phone, notes').eq('agency_id', agencyId).order('name').limit(2000);
    if (error) return setErr('Could not load your contacts. Refresh to try again.');
    setRows((data as C[]) || []);
  }, [sb, agencyId]);
  useEffect(() => { load(); }, [load]);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    setBusy(true); setErr('');
    const { error } = await sb.from('agent_contacts').insert({ agency_id: agencyId, kind: f.kind, name: f.name.trim(), email: f.email.trim() || null, phone: f.phone.trim() || null, notes: f.notes.trim() || null });
    setBusy(false);
    if (error) return setErr('That did not save. Please try again.');
    setF({ ...f, name: '', email: '', phone: '', notes: '' }); load();
  };
  const saveNotes = async (c: C, notes: string) => {
    if ((c.notes || '') === notes.trim()) return;
    const { error } = await sb.from('agent_contacts').update({ notes: notes.trim() || null, updated_at: new Date().toISOString() }).eq('id', c.id);
    if (error) setErr('Could not save that note.'); else setRows((l) => (l || []).map((x) => (x.id === c.id ? { ...x, notes: notes.trim() || null } : x)));
  };
  const remove = async (c: C) => {
    if (!confirm(`Delete ${c.name}?`)) return;
    setRows((l) => (l || []).filter((x) => x.id !== c.id));
    const { error } = await sb.from('agent_contacts').delete().eq('id', c.id);
    if (error) { setErr('That did not delete.'); load(); }
  };
  const t = q.trim().toLowerCase();
  const shown = (rows || []).filter((c) => (kind === 'all' || c.kind === kind) && (!t || [c.name, c.email, c.phone, c.notes].some((v) => (v || '').toLowerCase().includes(t))));
  return (
    <div>
      <form onSubmit={add} className="mb-6 grid gap-3 border-y py-4 ag-rule sm:grid-cols-6">
        <label className="text-xs text-slate-600">Type<select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} className={`${field} mt-1`}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="text-xs text-slate-600 sm:col-span-2">Name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} className={`${field} mt-1`} required /></label>
        <label className="text-xs text-slate-600">Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={200} className={`${field} mt-1`} /></label>
        <label className="text-xs text-slate-600">Phone<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} maxLength={40} className={`${field} mt-1`} /></label>
        <div className="flex items-end"><button type="submit" disabled={busy} className="ag-btn w-full px-4 py-2 text-sm">{busy ? 'Saving...' : 'Add contact'}</button></div>
        <label className="text-xs text-slate-600 sm:col-span-6">Notes (optional)<input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} maxLength={2000} className={`${field} mt-1`} /></label>
      </form>
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      <div className="mb-3 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone or notes" aria-label="Search contacts" className="min-w-[14rem] flex-1 rounded-[3px] border border-slate-300 px-3 py-2 text-sm" />
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type" className="rounded-[3px] border border-slate-300 px-2.5 py-2 text-sm"><option value="all">All types</option>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      {rows === null ? <p className="text-sm text-slate-500">Loading...</p> : shown.length === 0 ? <p className="text-sm text-slate-500">{rows.length === 0 ? 'No contacts yet. Add vendors, landlords and buyers here, or save someone from an enquiry.' : 'No contacts match that search.'}</p> : (
        <ul>{shown.map((c) => (
          <li key={c.id} className="border-t py-3 ag-rule">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="font-semibold text-slate-900">{c.name} <span className="ml-1 text-xs font-normal text-slate-500">{KINDS.find((k) => k[0] === c.kind)?.[1]}</span></p>
              <span className="flex items-center gap-3 text-sm">{c.email && <a href={`mailto:${c.email}`} className="text-teal-800 underline-offset-4 hover:underline">{c.email}</a>}{c.phone && <a href={`tel:${c.phone}`} className="text-teal-800 underline-offset-4 hover:underline">{c.phone}</a>}<button type="button" onClick={() => remove(c)} className="text-xs text-slate-500 underline">Delete</button></span>
            </div>
            <textarea defaultValue={c.notes || ''} onBlur={(e) => saveNotes(c, e.target.value)} rows={1} maxLength={2000} placeholder="Notes (only your team sees these)" className="mt-2 w-full rounded-[3px] border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-teal-600" />
          </li>))}</ul>
      )}
    </div>
  );
}
