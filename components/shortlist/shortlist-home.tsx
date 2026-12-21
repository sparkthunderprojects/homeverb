'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useSaved } from '@/components/property/saved-provider';
import { knownLists, rememberShortlist, type KnownList } from '@/components/shortlist/store';

export function ShortlistHome() {
  const router = useRouter();
  const { saved } = useSaved();
  const [lists, setLists] = useState<KnownList[]>([]);
  const [name, setN] = useState('');
  const [fromSaved, setFromSaved] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { setLists(knownLists()); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const sb = createSupabaseBrowserClient();
    const { data, error } = await sb.rpc('shortlist_create', { p_name: name || 'My shortlist' });
    if (error || !data) { setBusy(false); return setErr('Could not create the shortlist. Please try again.'); }
    const token = data as string;
    rememberShortlist(token, name || 'My shortlist');
    if (fromSaved) for (const id of saved.slice(0, 40)) await sb.rpc('shortlist_add', { p_token: token, p_property: id, p_by: 'Me' });
    router.push(`/shortlist/${token}`);
  };

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600';
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form onSubmit={create} className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold text-slate-900">Start a shortlist</h2>
        <p className="mt-1 text-sm text-slate-600">Keep the homes you are seriously considering in one place, with your own star rating and notes on each. No sign-up needed.</p>
        <label className="mt-4 block text-xs font-medium text-slate-600">Shortlist name<input className={input} value={name} onChange={(e) => setN(e.target.value)} placeholder="My shortlist" maxLength={80} /></label>
        {saved.length > 0 && (
          <label className="mt-3 flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={fromSaved} onChange={(e) => setFromSaved(e.target.checked)} /> Start with my {saved.length} saved {saved.length === 1 ? 'home' : 'homes'}</label>
        )}
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
        <button disabled={busy} className="mt-4 w-full rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">{busy ? 'Creating…' : 'Create shortlist'}</button>
        <p className="mt-2 text-[11px] text-slate-400">Your shortlist is kept for this device. Anyone you give its link to can see it.</p>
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
