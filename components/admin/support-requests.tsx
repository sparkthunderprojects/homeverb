'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type SupportRequest = { id: string; created_at: string; name: string | null; email: string; message: string; context: string | null; audience: string | null; status: string; agent_name: string | null };

export function SupportRequests({ initial }: { initial: SupportRequest[] }) {
  const [rows, setRows] = useState(initial);
  async function setStatus(id: string, status: 'new' | 'done') {
    const { error } = await createSupabaseBrowserClient().from('support_requests').update({ status }).eq('id', id);
    if (!error) setRows((r) => r.map((x) => (x.id === id ? { ...x, status } : x)));
  }
  if (!rows.length) return <p className="text-sm text-slate-500">No questions have been sent yet.</p>;
  return (
    <ul className="divide-y divide-slate-200 border border-slate-200 bg-white">
      {rows.map((r) => (
        <li key={r.id} className="p-4 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-semibold text-slate-900">{r.name || 'No name'} <a className="font-normal text-teal-700 underline" href={`mailto:${r.email}`}>{r.email}</a></p>
            <p className="text-xs text-slate-500">{new Date(r.created_at).toLocaleString('en-GB')}{r.audience ? `, from ${r.audience}` : ''}{r.agent_name ? `, ${r.agent_name}` : ''}</p>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-slate-800">{r.message}</p>
          {r.context && <details className="mt-2 text-slate-600"><summary className="cursor-pointer text-xs">Conversation with the assistant</summary><p className="mt-1 whitespace-pre-wrap text-xs">{r.context}</p></details>}
          <div className="mt-3 flex items-center gap-3">
            <span className={`text-xs font-semibold ${r.status === 'done' ? 'text-emerald-700' : 'text-amber-700'}`}>{r.status === 'done' ? 'Done' : 'New'}</span>
            <button type="button" onClick={() => setStatus(r.id, r.status === 'done' ? 'new' : 'done')} className="border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50" style={{ borderRadius: 3 }}>{r.status === 'done' ? 'Mark as new' : 'Mark as done'}</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
