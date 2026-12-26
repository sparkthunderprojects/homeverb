'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { MERGE_FIELDS } from '@/lib/reply-templates';

type T = { id: string; title: string; body: string };
const field = 'w-full rounded-[3px] border border-slate-300 bg-white px-2.5 py-2 text-sm';

export function TemplatesManager({ agencyId }: { agencyId: string }) {
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [rows, setRows] = useState<T[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await sb.from('reply_templates').select('id, title, body').eq('agency_id', agencyId).order('title').limit(200);
    if (error) return setErr('Could not load your templates. Refresh to try again.');
    setRows((data as T[]) || []);
  }, [sb, agencyId]);
  useEffect(() => { load(); }, [load]);
  const reset = () => { setEditing(null); setTitle(''); setBody(''); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return setErr('Give the template a name and some text.');
    setBusy(true); setErr('');
    const { error } = editing ? await sb.from('reply_templates').update({ title: title.trim(), body: body.trim() }).eq('id', editing) : await sb.from('reply_templates').insert({ agency_id: agencyId, title: title.trim(), body: body.trim() });
    setBusy(false);
    if (error) return setErr('That did not save. Please try again.');
    reset(); load();
  };
  const remove = async (t: T) => {
    if (!confirm(`Delete "${t.title}"?`)) return;
    setRows((l) => (l || []).filter((x) => x.id !== t.id));
    const { error } = await sb.from('reply_templates').delete().eq('id', t.id);
    if (error) { setErr('That did not delete.'); load(); }
  };
  return (
    <div>
      <form onSubmit={save} className="mb-8 border-y py-4 ag-rule">
        <p className="mb-2 text-sm font-semibold text-slate-900">{editing ? 'Edit template' : 'New template'}</p>
        <label className="mb-3 block text-xs text-slate-600">Name<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className={`${field} mt-1`} /></label>
        <label className="block text-xs text-slate-600">Reply text<textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} maxLength={3000} className={`${field} mt-1`} /></label>
        <p className="mt-2 text-xs text-slate-500">You can put these in the text and they are filled in for each enquiry: {MERGE_FIELDS.map((m) => <button key={m.key} type="button" onClick={() => setBody((b) => b + m.key)} className="mr-2 underline">{m.key} <span className="text-slate-400">({m.label})</span></button>)}</p>
        <div className="mt-3 flex gap-2"><button type="submit" disabled={busy} className="ag-btn px-4 py-2 text-sm">{busy ? 'Saving...' : editing ? 'Save changes' : 'Add template'}</button>{editing && <button type="button" onClick={reset} className="px-3 py-2 text-sm text-slate-600 underline">Cancel</button>}</div>
      </form>
      {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
      {rows === null ? <p className="text-sm text-slate-500">Loading...</p> : rows.length === 0 ? <p className="text-sm text-slate-500">No templates yet. Add the replies you send most often, such as a viewing offer or a request for a chain position.</p> : (
        <ul>{rows.map((t) => (
          <li key={t.id} className="border-t py-3 ag-rule">
            <div className="flex items-start justify-between gap-3"><p className="font-semibold text-slate-900">{t.title}</p><span className="flex gap-3 text-xs"><button type="button" onClick={() => { setEditing(t.id); setTitle(t.title); setBody(t.body); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="underline">Edit</button><button type="button" onClick={() => remove(t)} className="text-slate-500 underline">Delete</button></span></div>
            <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{t.body}</p>
          </li>))}</ul>
      )}
    </div>
  );
}
