'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Trash2, Check } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { SignOutButton } from '@/components/auth/sign-out-button';

type Search = { id: string; label: string | null; params: string; frequency: string; created_at: string };
type Enq = { id: string; kind: string; message: string; created_at: string; responded_at: string | null; property_id: string | null; propertyLabel: string };

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const box = 'rounded-xl border border-slate-200 bg-white p-5';

export function AccountPanels({ name: initialName, email, searches: s0, enquiries }: { name: string; email: string; searches: Search[]; enquiries: Enq[] }) {
  const [name, setName] = useState(initialName);
  const [saved, setSaved] = useState(false);
  const [searches, setSearches] = useState(s0);
  const [err, setErr] = useState('');

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const { error } = await createSupabaseBrowserClient().auth.updateUser({ data: { full_name: name.trim().slice(0, 80) } });
    if (error) return setErr('Could not save your name. Please try again.');
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };
  const removeSearch = async (id: string) => {
    const { error } = await createSupabaseBrowserClient().rpc('delete_my_saved_search', { p_id: id });
    if (!error) setSearches((x) => x.filter((r) => r.id !== id));
  };

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-2">
      <section className={box}>
        <h2 className="text-lg font-bold text-slate-900">Your details</h2>
        <form onSubmit={saveName} className="mt-3 space-y-3">
          <label className="block text-xs font-medium text-slate-600">Name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600" /></label>
          <label className="block text-xs font-medium text-slate-600">Email<input value={email} readOnly className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500" /></label>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <div className="flex items-center gap-3">
            <button className="rounded-lg bg-[#124E50] px-4 py-2 text-sm font-semibold text-white">Save</button>
            {saved && <span className="inline-flex items-center gap-1 text-sm text-emerald-700"><Check className="h-4 w-4" /> Saved</span>}
            <span className="ml-auto"><SignOutButton redirect="/" /></span>
          </div>
        </form>
      </section>

      <section className={box}>
        <h2 className="text-lg font-bold text-slate-900">Quick links</h2>
        <ul className="mt-3 space-y-2 text-sm font-semibold text-teal-700">
          <li><Link href="/shortlist" className="hover:underline">My shortlist</Link></li>
          <li><Link href="/viewing-planner" className="hover:underline">Plan a viewing day</Link></li>
          <li><Link href="/affordability" className="hover:underline">What can I afford?</Link></li>
          <li><Link href="/home-value" className="hover:underline">What&apos;s my home worth?</Link></li>
        </ul>
      </section>

      <section className={box}>
        <h2 className="text-lg font-bold text-slate-900">Saved searches</h2>
        {searches.length === 0 ? <p className="mt-2 text-sm text-slate-600">None yet. Use &ldquo;Save search&rdquo; on the results page. Searches saved with this email address appear here.</p> : (
          <ul className="mt-2 divide-y divide-slate-100">
            {searches.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0"><Link href={`/properties?${s.params}`} className="block truncate font-semibold text-slate-900 hover:text-teal-700">{s.label || 'Saved search'}</Link><p className="text-xs text-slate-500">{s.frequency} alerts · saved {fmt(s.created_at)}</p></div>
                <button onClick={() => removeSearch(s.id)} aria-label="Delete saved search" className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={box}>
        <h2 className="text-lg font-bold text-slate-900">My enquiries</h2>
        {enquiries.length === 0 ? <p className="mt-2 text-sm text-slate-600">Enquiries you send with this email address appear here.</p> : (
          <ul className="mt-2 divide-y divide-slate-100">
            {enquiries.map((e) => (
              <li key={e.id} className="py-2.5 text-sm">
                <p className="font-semibold text-slate-900">{e.kind === 'viewing' ? 'Viewing request' : 'Enquiry'} · {e.property_id ? <Link href={`/properties/${e.property_id}`} className="hover:text-teal-700">{e.propertyLabel}</Link> : e.propertyLabel}</p>
                <p className="text-xs text-slate-500">Sent {fmt(e.created_at)}{e.responded_at ? ` · agent replied ${fmt(e.responded_at)}` : ' · waiting for a reply'}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
