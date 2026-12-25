'use client';

import { bumpPublicData } from '@/lib/revalidate';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type Uni = { id: string; name: string; city: string | null; website: string | null };

export function ClaimUniversity({ email, confirmed }: { email: string; confirmed: boolean }) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const [q, setQ] = useState('');
  const [phone, setPhone] = useState('');
  const [results, setResults] = useState<Uni[]>([]);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const term = q.trim().replace(/[%,()]/g, ' ');
    if (term.length < 2) return;
    const { data } = await sb.from('universities').select('id, name, city, website').ilike('name', `%${term}%`).order('name').limit(12);
    setResults((data || []) as Uni[]);
    setSearched(true);
  };

  const claim = async (u: Uni) => {
    setBusy(u.id);
    setError('');
    const { error } = await sb.rpc('claim_university', { p_university_id: u.id, p_phone: phone || null });
    setBusy(null);
    if (error) return setError(error.message);
    bumpPublicData();
    router.push('/dashboard/student');
    router.refresh();
  };

  const domain = email.split('@')[1]?.toLowerCase() || '';
  const matches = (u: Uni) => {
    const host = (u.website || '').toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
    return Boolean(host && domain && (domain === host || domain.endsWith(`.${host}`)));
  };
  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';

  return (
    <div className="mt-6 space-y-5">
      {!confirmed && <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">Confirm your email address first. We sent you a link when you signed up.</p>}
      <form onSubmit={search} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="University name" className={`${input} py-3 pl-9`} />
        </div>
        <button className="rounded-lg bg-[#124E50] px-5 text-sm font-semibold text-white">Search</button>
      </form>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Accommodation office phone (optional)" className={input} />
      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {searched && results.length === 0 && <p className="text-sm text-slate-600">No university matches. <a href="mailto:hello@homeverb.co.uk" className="font-medium text-teal-700 hover:underline">Tell us which one is missing.</a></p>}
      <div className="space-y-3">
        {results.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">{u.name}</p>
              <p className="text-sm text-slate-500">{u.city}</p>
            </div>
            <div className="text-right">
              <button disabled={busy === u.id || !confirmed} onClick={() => claim(u)} className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
                {busy === u.id ? 'Sending…' : 'This is my university'}
              </button>
              <p className="mt-1 max-w-[17rem] text-[11px] text-slate-500">
                {matches(u) ? 'Your email is on the university’s own domain. We still review every university before it goes live.' : 'Your email is not on the university’s domain, so we may ask for proof that you work there.'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
