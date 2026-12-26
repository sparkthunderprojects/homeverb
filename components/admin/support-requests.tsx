'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type SupportRequest = { id: string; created_at: string; name: string | null; email: string; message: string; context: string | null; audience: string | null; status: string; agent_name: string | null; reply: string | null; replied_at: string | null };

export function SupportRequests({ initial }: { initial: SupportRequest[] }) {
  const [rows, setRows] = useState(initial);
  const [text, setText] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Record<string, string>>({});
  const note = (id: string, m: string) => setMsg((s) => ({ ...s, [id]: m }));

  async function setStatus(id: string, status: 'new' | 'done') {
    const { error } = await createSupabaseBrowserClient().from('support_requests').update({ status }).eq('id', id);
    if (!error) setRows((r) => r.map((x) => (x.id === id ? { ...x, status } : x)));
  }
  async function draft(id: string) {
    setBusy(id); note(id, '');
    try {
      const r = await fetch('/api/admin/support-draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) });
      const j = await r.json();
      if (!r.ok) note(id, j.error || 'Could not draft.'); else setText((t) => ({ ...t, [id]: j.draft }));
    } catch { note(id, 'Could not draft.'); }
    setBusy(null);
  }
  async function send(id: string) {
    const reply = (text[id] || '').trim();
    if (reply.length < 2) return note(id, 'Write a reply first.');
    setBusy(id); note(id, '');
    const { error } = await createSupabaseBrowserClient().rpc('support_reply', { p_id: id, p_reply: reply });
    setBusy(null);
    if (error) return note(id, 'Could not save the reply.');
    setRows((r) => r.map((x) => (x.id === id ? { ...x, reply, replied_at: new Date().toISOString(), status: 'done' } : x)));
    note(id, 'Saved. It shows in their Your questions page and is emailed if email is set up.');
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
          {r.reply && <div className="mt-3 border-l-2 border-slate-300 pl-3"><p className="text-xs text-slate-500">Your reply, {r.replied_at ? new Date(r.replied_at).toLocaleString('en-GB') : ''}</p><p className="whitespace-pre-wrap text-slate-800">{r.reply}</p></div>}
          <div className="mt-3">
            <label className="block text-xs font-semibold text-slate-600">{r.reply ? 'Send a new reply' : 'Reply'}
              <textarea rows={4} value={text[r.id] ?? ''} onChange={(e) => setText((t) => ({ ...t, [r.id]: e.target.value }))} className="mt-1 w-full rounded-[3px] border border-slate-300 px-2 py-1.5 text-sm font-normal" />
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy === r.id} onClick={() => draft(r.id)} className="border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Draft with AI</button>
              <button type="button" disabled={busy === r.id} onClick={() => send(r.id)} className="bg-[#124E50] px-3 py-1 text-xs font-semibold text-white disabled:opacity-50">Save and send reply</button>
              <span className={`text-xs font-semibold ${r.status === 'done' ? 'text-emerald-700' : 'text-amber-700'}`}>{r.status === 'done' ? 'Done' : 'New'}</span>
              <button type="button" onClick={() => setStatus(r.id, r.status === 'done' ? 'new' : 'done')} className="border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">{r.status === 'done' ? 'Mark as new' : 'Mark as done'}</button>
              {msg[r.id] && <span role="status" className="text-xs text-slate-600">{msg[r.id]}</span>}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
