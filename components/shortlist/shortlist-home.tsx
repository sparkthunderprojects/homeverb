'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useSaved } from '@/components/property/saved-provider';
import { knownLists, rememberShortlist, getName, setName, type KnownList } from '@/components/shortlist/store';

export function ShortlistHome() {
  const router = useRouter();
  const { saved } = useSaved();
  const [lists, setLists] = useState<KnownList[]>([]);
  const [name, setN] = useState('');
  const [you, setYou] = useState('');
  const [fromSaved, setFromSaved] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { setLists(knownLists()); setYou(getName()); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    setName(you);
    const sb = createSupabaseBrowserClient();
    const { data, error } = await sb.rpc('shortlist_create', { p_name: name || 'Our shortlist' });
    if (error || !data) { setBusy(false); return setErr('Could not create the shortlist. Please try again.'); }
    const token = data as string;
    rememberShortlist(token, name || 'Our shortlist');
    if (fromSaved) for (const id of saved.slice(0, 40)) await sb.rpc('shortlist_add', { p_token: token, p_property: id, p_by: you || 'Me' });
    router.push(`/shortlist/${token}`);
  };

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600';
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form onSubmit={create} className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold text-slate-900">Start a shared shortlist</h2>
        <p className="mt-1 text-sm text-slate-600">Share one link with your partner, family or friends. Everyone can add homes, score them out of 5 and leave comments. No sign-up needed.</p>
        <label className="mt-4 block text-xs font-medium text-slate-600">Shortlist name<input className={input} value={name} onChange={(e) => setN(e.target.value)} placeholder="Our shortlist" maxLength={80} /></label>
        <label className="mt-3 block text-xs font-medium text-slate-600">Your name (shown next to your scores)<input className={input} value={you} onChange={(e) => setYou(e.target.value)} placeholder="e.g. Sam" maxLength={40} /></label>
        {saved.length > 0 && (
          <label className="mt-3 flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={fromSaved} onChange={(e) => setFromSaved(e.target.checked)} /> Start with my {saved.length} saved {saved.length === 1 ? 'home' : 'homes'}</label>
        )}
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
        <button disabled={busy} className="mt-4 w-full rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">{busy ? 'Creating…' : 'Create shortlist'}</button>
        <p className="mt-2 text-[11px] text-slate-400">Anyone with the link can view and edit the shortlist, so only share it with people you trust.</p>
      </form>
      <div>
        <h2 className="text-lg font-bold text-slate-900">Your shortlists on this device</h2>
        {lists.length === 0 ? <p className="mt-2 text-sm text-slate-500">None yet. Once you create one it will appear here.</p> : (
          <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {lists.map((l) => (<li key={l.token}><Link href={`/shortlist/${l.token}`} className="block px-4 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50">{l.name}</Link></li>))}
          </ul>
        )}
      </div>
    </div>
  );
}
