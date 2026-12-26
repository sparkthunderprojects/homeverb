'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

/** Small buttons used on the Places list: do this one next, or put a rejected one back in the queue. */
export function PlaceQuickAction({ slug, action, label }: { slug: string; action: 'do_next' | 'requeue'; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy} onClick={async () => { setBusy(true); await createSupabaseBrowserClient().rpc('admin_place_decide', { p_slug: slug, p_action: action }); router.refresh(); setBusy(false); }} className="border border-slate-300 bg-white px-2 py-1 text-xs font-medium hover:bg-slate-50 disabled:opacity-50">{busy ? '...' : label}</button>
  );
}

/** Adds one more place to the queue. */
export function PlaceAdd() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', county: '', local_authority: '', place_type: 'town' });
  const [msg, setMsg] = useState('');
  const add = async () => {
    const name = f.name.trim();
    if (!name || !f.county.trim() || !f.local_authority.trim()) { setMsg('Name, county and council area are needed.'); return; }
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const { error } = await createSupabaseBrowserClient().from('place_profiles').insert({ slug, place_id: `UK-${slug.toUpperCase()}`, name, place_type: f.place_type, county: f.county.trim(), local_authority: f.local_authority.trim(), priority: 60 });
    if (error) { setMsg(error.code === '23505' ? 'That place is already in the list.' : 'Could not add it.'); return; }
    setF({ name: '', county: '', local_authority: '', place_type: 'town' }); setMsg('Added to the queue.'); router.refresh();
  };
  const input = 'border border-slate-300 bg-white px-2 py-1.5 text-sm';
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-xs text-slate-600">Place<br /><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} /></label>
      <label className="text-xs text-slate-600">County<br /><input value={f.county} onChange={(e) => setF({ ...f, county: e.target.value })} className={input} /></label>
      <label className="text-xs text-slate-600">Council area<br /><input value={f.local_authority} onChange={(e) => setF({ ...f, local_authority: e.target.value })} className={input} /></label>
      <label className="text-xs text-slate-600">Type<br /><select value={f.place_type} onChange={(e) => setF({ ...f, place_type: e.target.value })} className={input}><option>city</option><option>town</option><option>suburb</option><option>village</option></select></label>
      <button type="button" onClick={add} className="border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50">Add to queue</button>
      {msg && <span className="text-xs text-slate-600">{msg}</span>}
    </div>
  );
}
