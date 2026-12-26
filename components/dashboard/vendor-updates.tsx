'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type U = { id: string; note: string; created_at: string };

export function VendorUpdates({ propertyId, agencyId }: { propertyId: string; agencyId: string }) {
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [rows, setRows] = useState<U[] | null>(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await sb.from('vendor_updates').select('id, note, created_at').eq('property_id', propertyId).order('created_at', { ascending: false }).limit(20);
    if (error) return setErr('Could not load updates.');
    setRows((data as U[]) || []);
  }, [sb, propertyId]);
  useEffect(() => { load(); }, [load]);
  const post = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy(true); setErr('');
    const { error } = await sb.from('vendor_updates').insert({ property_id: propertyId, agency_id: agencyId, note: note.trim() });
    setBusy(false);
    if (error) return setErr('That did not save. Please try again.');
    setNote(''); load();
  };
  const remove = async (u: U) => {
    setRows((l) => (l || []).filter((x) => x.id !== u.id));
    const { error } = await sb.from('vendor_updates').delete().eq('id', u.id);
    if (error) { setErr('That did not delete.'); load(); }
  };
  return (
    <section className="mt-8 border-t pt-5 ag-rule print:hidden">
      <h2 className="ag-display text-xl font-semibold text-slate-900">A note for the seller</h2>
      <p className="mb-3 mt-1 text-sm text-slate-600">Write a short update, such as feedback from viewings or what you plan next. The seller sees your latest notes at the top of their private link, as soon as you save. Keep it factual: nothing here is advice on price or the sale.</p>
      <form onSubmit={post}>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000} className="w-full rounded-[3px] border border-slate-300 p-2 text-sm" placeholder="For example: Four viewings this week. Two said the garden is the main draw." />
        <div className="mt-2 flex items-center gap-3"><button type="submit" disabled={busy || !note.trim()} className="ag-btn px-4 py-2 text-sm">{busy ? 'Saving...' : 'Show to the seller'}</button><span className="text-xs text-slate-500">{note.length}/1000</span></div>
      </form>
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      {rows && rows.length > 0 && <ul className="mt-4">{rows.map((u) => (
        <li key={u.id} className="flex items-start justify-between gap-3 border-t py-2 text-sm ag-rule"><span><span className="block text-xs text-slate-500">{new Date(u.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span><span className="whitespace-pre-line text-slate-800">{u.note}</span></span><button type="button" onClick={() => remove(u)} className="shrink-0 text-xs text-slate-500 underline">Remove</button></li>))}</ul>}
    </section>
  );
}
