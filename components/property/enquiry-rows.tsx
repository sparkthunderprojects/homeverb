'use client';

import { useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { ReferToBroker } from '@/components/property/refer-to-broker';
import { STAGES } from '@/lib/completeness';
import { MORTGAGES, POSITIONS, TIMEFRAMES, labelOf, readyToMove } from '@/lib/buyer-profile';

export type EnquiryRow = { id: string; property_id: string | null; name: string; email: string; phone: string | null; message: string; kind: string; status: string; created_at: string; responded_at: string | null; propertyLabel: string; agent_note?: string | null; contactName?: string | null; buyer_position?: string | null; mortgage_status?: string | null; move_timeframe?: string | null };

const fmt = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const stageOf = (r: EnquiryRow) => (STAGES.some((s) => s.key === r.status) ? r.status : r.responded_at ? 'replied' : 'new');

export function EnquiryRows({ rows: initial }: { rows: EnquiryRow[] }) {
  const [rows, setRows] = useState(initial.map((r) => ({ ...r, status: stageOf(r) })));
  const [filter, setFilter] = useState<string>('all');
  const [err, setErr] = useState('');
  const sb = () => createSupabaseBrowserClient();

  const setStage = async (id: string, stage: string) => {
    setErr('');
    const row = rows.find((r) => r.id === id);
    if (!row) return;
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { status: stage, stage_updated_at: now };
    if (stage !== 'new' && !row.responded_at) patch.responded_at = now;
    const { error } = await sb().from('enquiries').update(patch).eq('id', id);
    if (error) return setErr('Could not update that enquiry. Please try again.');
    setRows((list) => list.map((x) => (x.id === id ? { ...x, status: stage, responded_at: (patch.responded_at as string) || x.responded_at } : x)));
  };
  const saveNote = async (id: string, note: string) => {
    const { error } = await sb().from('enquiries').update({ agent_note: note.trim() || null }).eq('id', id);
    if (error) setErr('Could not save that note.');
  };

  if (rows.length === 0) return <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">No enquiries yet. They will appear here as soon as someone contacts you about a listing.</p>;
  const shown = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const count = (k: string) => rows.filter((r) => r.status === k).length;

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {[{ key: 'all', label: 'All' }, ...STAGES].map((s) => (
          <button key={s.key} onClick={() => setFilter(s.key)} aria-pressed={filter === s.key} className={`rounded-full border px-3 py-1 text-xs font-semibold ${filter === s.key ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
            {s.label} {s.key === 'all' ? rows.length : count(s.key)}
          </button>
        ))}
      </div>
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      <ul className="space-y-3">
        {shown.map((r) => (
          <li key={r.id} className={`rounded-xl border bg-white p-4 ${r.status === 'new' ? 'border-teal-300' : 'border-slate-200'}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{r.name} <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{r.kind === 'viewing' ? 'Viewing request' : r.kind === 'valuation' ? 'Valuation' : 'Enquiry'}</span></p>
                <p className="text-xs text-slate-500">{fmt(r.created_at)} · {r.propertyLabel}{r.contactName ? ` · for ${r.contactName}` : ''}</p>
              </div>
              <select value={r.status} onChange={(e) => setStage(r.id, e.target.value)} aria-label="Stage" className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700">
                {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
            {(r.buyer_position || r.mortgage_status || r.move_timeframe) && (
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-600">
                {readyToMove(r.mortgage_status, r.move_timeframe) && <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-800">Ready to move</span>}
                {[labelOf(POSITIONS, r.buyer_position), labelOf(MORTGAGES, r.mortgage_status), labelOf(TIMEFRAMES, r.move_timeframe)].filter(Boolean).map((t) => <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5">{t}</span>)}
              </p>
            )}
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{r.message}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Re: ${r.propertyLabel}`)}`} onClick={() => r.status === 'new' && setStage(r.id, 'replied')} className="inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-3 py-1.5 font-semibold text-white"><Mail className="h-4 w-4" /> Reply</a>
              {r.phone && <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700"><Phone className="h-4 w-4" /> {r.phone}</a>}
              <ReferToBroker enquiryId={r.id} buyerName={r.name} />
            </div>
            <textarea defaultValue={r.agent_note || ''} onBlur={(e) => saveNote(r.id, e.target.value)} rows={1} maxLength={500} placeholder="Private note (only your team sees this)" className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-teal-600" />
          </li>
        ))}
      </ul>
    </div>
  );
}
