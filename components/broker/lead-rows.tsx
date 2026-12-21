'use client';

import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { LEAD_STAGES, PURPOSES } from '@/lib/broker-constants';

const gbp = (n: number | null) => (n == null ? '—' : `£${n.toLocaleString('en-GB')}`);

export function LeadRows({ leads, advisers }: { leads: any[]; advisers: { id: string; full_name: string }[] }) {
  const sb = createSupabaseBrowserClient();
  const [rows, setRows] = useState<any[]>(leads);
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState('');

  const patch = async (id: string, changes: Record<string, unknown>) => {
    setErr('');
    const row = rows.find((r) => r.id === id);
    const extra: Record<string, unknown> = {};
    if (changes.stage && changes.stage !== row.stage) {
      extra.stage_updated_at = new Date().toISOString();
      if (!row.responded_at && changes.stage !== 'new') extra.responded_at = new Date().toISOString();
    }
    const { error } = await sb.from('mortgage_leads').update({ ...changes, ...extra }).eq('id', id);
    if (error) { setErr('Could not save that change.'); return; }
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...changes, ...extra } : r)));
  };

  const shown = rows.filter((r) => filter === 'all' || (filter === 'open' ? !['completed', 'lost'].includes(r.stage) : r.stage === filter));
  const input = 'rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm';

  return (
    <div>
      <div className="flex flex-wrap gap-2 text-sm">
        {[{ key: 'all', label: 'All' }, { key: 'open', label: 'Open' }, ...LEAD_STAGES.map((s) => ({ key: s.key as string, label: s.label }))].map((t) => (
          <button key={t.key} onClick={() => setFilter(t.key)} className={`rounded-full border px-3 py-1 ${filter === t.key ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700'}`}>{t.label}</button>
        ))}
      </div>
      {err && <p className="mt-3 text-sm text-red-700">{err}</p>}
      {shown.length === 0 && <p className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">No leads here yet.</p>}
      <ul className="mt-4 space-y-3">
        {shown.map((l) => (
          <li key={l.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{l.name} <span className="font-normal text-slate-500">· {PURPOSES[l.purpose] || l.purpose}</span></p>
                <p className="text-sm text-slate-600">
                  <a href={`mailto:${l.email}`} className="text-teal-700 hover:underline">{l.email}</a>
                  {l.phone && <> · <a href={`tel:${l.phone}`} className="text-teal-700 hover:underline">{l.phone}</a></>}
                </p>
                <p className="mt-1 text-sm text-slate-600">Property {gbp(l.property_price)} · Deposit {gbp(l.deposit)}{l.preferred_time ? ` · Best time: ${l.preferred_time}` : ''}</p>
                <p className="text-xs text-slate-500">{new Date(l.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })} · from {l.source}</p>
              </div>
              <select value={l.stage} onChange={(e) => patch(l.id, { stage: e.target.value })} className={input}>
                {LEAD_STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
            {l.message && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{l.message}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button onClick={() => setOpen(open === l.id ? null : l.id)} className="text-sm font-medium text-teal-700 hover:underline">{open === l.id ? 'Hide note' : l.note ? 'Edit private note' : 'Add private note'}</button>
              {advisers.length > 0 && (
                <select value={l.adviser_id || ''} onChange={(e) => patch(l.id, { adviser_id: e.target.value || null })} className={input}>
                  <option value="">No adviser assigned</option>
                  {advisers.map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}
                </select>
              )}
            </div>
            {open === l.id && (
              <textarea defaultValue={l.note || ''} onBlur={(e) => e.target.value !== (l.note || '') && patch(l.id, { note: e.target.value })} rows={3} maxLength={2000} placeholder="Private to your firm. Saved when you click away." className="mt-2 w-full rounded-lg border border-slate-300 p-2 text-sm" />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
