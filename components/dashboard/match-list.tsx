'use client';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export type Match = { id: string; name: string; email: string | null; phone: string | null; notes: string | null; last_contacted_at: string | null };

export function MatchList({ matches, subject, body }: { matches: Match[]; subject: string; body: string }) {
  const [done, setDone] = useState<string[]>([]);
  const withEmail = matches.filter((m) => m.email);
  const markAll = async (ids: string[]) => {
    const sb = createSupabaseBrowserClient();
    await sb.from('applicants').update({ last_contacted_at: new Date().toISOString() }).in('id', ids);
    setDone((d) => [...d, ...ids]);
  };
  return (
    <div>
      {withEmail.length > 0 && (
        <div className="mb-4 border-y py-3 ag-rule">
          <p className="mb-2 text-sm text-slate-700">Open one email to all {withEmail.length} in your email app, with everyone hidden in Bcc. Read it and send it yourself.</p>
          <a href={`mailto:?bcc=${encodeURIComponent(withEmail.map((m) => m.email).join(','))}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} onClick={() => markAll(withEmail.map((m) => m.id))} className="ag-btn inline-block px-4 py-2 text-sm">Email all {withEmail.length}</a>
        </div>
      )}
      <ul>{matches.map((m) => (
        <li key={m.id} className="flex flex-wrap items-start justify-between gap-2 border-t py-2.5 text-sm ag-rule">
          <div><p className="font-semibold text-slate-900">{m.name}</p><p className="text-xs text-slate-500">{done.includes(m.id) ? 'Marked as contacted' : m.last_contacted_at ? `Last contacted ${new Date(m.last_contacted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'Not contacted yet'}{m.notes ? ` · ${m.notes}` : ''}</p></div>
          <span className="flex gap-3">{m.email && <a href={`mailto:${m.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} onClick={() => markAll([m.id])} className="text-teal-800 underline-offset-4 hover:underline">Email</a>}{m.phone && <a href={`tel:${m.phone}`} onClick={() => markAll([m.id])} className="text-teal-800 underline-offset-4 hover:underline">{m.phone}</a>}</span>
        </li>))}</ul>
    </div>
  );
}
