'use client';

import { useState } from 'react';
import { Mail, Phone, Check } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type EnquiryRow = { id: string; property_id: string | null; name: string; email: string; phone: string | null; message: string; kind: string; status: string; created_at: string; responded_at: string | null; propertyLabel: string };

const fmt = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function EnquiryRows({ rows: initial }: { rows: EnquiryRow[] }) {
  const [rows, setRows] = useState(initial);
  const [err, setErr] = useState('');

  const markReplied = async (id: string) => {
    setErr('');
    const at = new Date().toISOString();
    const { error } = await createSupabaseBrowserClient().from('enquiries').update({ responded_at: at, status: 'replied' }).eq('id', id);
    if (error) return setErr('Could not update that enquiry. Please try again.');
    setRows((r) => r.map((x) => (x.id === id ? { ...x, responded_at: at, status: 'replied' } : x)));
  };

  if (rows.length === 0) return <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">No enquiries yet. They will appear here as soon as someone contacts you about a listing.</p>;
  return (
    <div>
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} className={`rounded-xl border bg-white p-4 ${r.responded_at ? 'border-slate-200' : 'border-teal-300'}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{r.name} <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{r.kind === 'viewing' ? 'Viewing request' : 'Enquiry'}</span></p>
                <p className="text-xs text-slate-500">{fmt(r.created_at)} · {r.propertyLabel}</p>
              </div>
              {r.responded_at ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><Check className="h-3.5 w-3.5" /> Replied {fmt(r.responded_at)}</span> : <span className="text-xs font-semibold text-teal-700">New</span>}
            </div>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{r.message}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Re: ${r.propertyLabel}`)}`} onClick={() => !r.responded_at && markReplied(r.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#124E50] px-3 py-1.5 font-semibold text-white"><Mail className="h-4 w-4" /> Reply by email</a>
              {r.phone && <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700"><Phone className="h-4 w-4" /> {r.phone}</a>}
              {!r.responded_at && <button onClick={() => markReplied(r.id)} className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:border-teal-400">Mark as replied</button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
