'use client';

import { bumpPublicData } from '@/lib/revalidate';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BadgeCheck, MapPin, Search } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { AGENCY_COLS, agencyAddress, agencySearchFilter, hostOf, type Agency } from '@/lib/agency-utils';
import { FormNotice } from '@/components/ui/form-notice';

export function ClaimAgency({ initialId, email, confirmed }: { initialId?: string; email: string; confirmed: boolean }) {
  const router = useRouter();
  const sb = createSupabaseBrowserClient();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Agency[]>([]);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [f, setF] = useState({ name: '', phone: '', city: '', postcode: '', website: '' });

  useEffect(() => {
    if (!initialId) return;
    sb.from('agency_directory_public').select(AGENCY_COLS).eq('id', initialId).maybeSingle().then(({ data }) => {
      if (data) {
        setResults([data as unknown as Agency]);
        setSearched(true);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialId]);

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    const filter = agencySearchFilter(q);
    if (!filter) return;
    const { data } = await sb.from('agency_directory_public').select(AGENCY_COLS).or(filter).order('claimed').order('name').limit(12);
    setResults((data || []) as unknown as Agency[]);
    setSearched(true);
  };

  const claim = async (a: Agency) => {
    setBusy(a.id);
    setError('');
    const { error } = await sb.rpc('claim_agency', { p_directory_id: a.id });
    setBusy(null);
    if (error) return setError(error.message);
    router.push('/dashboard/listings');
    bumpPublicData(); router.refresh();
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('create');
    setError('');
    const { error } = await sb.rpc('create_agency', {
      p_name: f.name, p_phone: f.phone, p_city: f.city, p_postcode: f.postcode, p_website: f.website || null,
    });
    setBusy(null);
    if (error) return setError(error.message);
    router.push('/dashboard/listings');
    bumpPublicData(); router.refresh();
  };

  const domain = email.split('@')[1]?.toLowerCase();
  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10';

  return (
    <div className="mt-6 space-y-6">
      <form onSubmit={search} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Agency name, town or postcode" className={`${input} py-3 pl-9`} />
        </div>
        <button className="rounded-lg bg-[#124E50] px-5 text-sm font-semibold text-white">Search</button>
      </form>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {searched && (
        <div className="space-y-3">
          {results.length === 0 && <p className="text-sm text-slate-500">No agencies match. Add yours below.</p>}
          {results.map((a) => {
            const match = a.website && domain && hostOf(a.website).toLowerCase() === domain;
            return (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{a.name}</p>
                  <p className="flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-3.5 w-3.5" />{agencyAddress(a)}</p>
                  {a.website && <p className="text-xs text-slate-400">{hostOf(a.website)}</p>}
                </div>
                {a.claimed ? (
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700"><BadgeCheck className="h-4 w-4" /> Already claimed</span>
                ) : (
                  <div className="text-right">
                    <button disabled={busy === a.id} onClick={() => claim(a)} className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
                      {busy === a.id ? 'Claiming…' : 'This is my agency'}
                    </button>
                    <p className="mt-1 max-w-[16rem] text-[11px] text-slate-500">
                      {match && confirmed ? 'Your email matches their website, so this will be approved straight away.' : match ? 'Your email matches their website. Confirm your email for instant approval.' : 'We will review your claim before your listings go public.'}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5">
        <button type="button" onClick={() => setShowCreate((s) => !s)} className="text-sm font-semibold text-teal-700 hover:underline">
          {showCreate ? 'Hide' : 'Can’t find your agency? Add it'}
        </button>
        {showCreate && (
          <form onSubmit={create} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input required className={`${input} sm:col-span-2`} placeholder="Agency name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <input className={input} placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            <input className={input} placeholder="Website" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
            <input className={input} placeholder="Town / city" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
            <input className={input} placeholder="Postcode" value={f.postcode} onChange={(e) => setF({ ...f, postcode: e.target.value })} />
            <FormNotice kind="pro" />
            <button disabled={busy === 'create'} className="rounded-lg bg-[#124E50] px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2 disabled:opacity-60">
              {busy === 'create' ? 'Creating…' : 'Create my agency'}
            </button>
            <p className="text-xs text-slate-500 sm:col-span-2">New agencies are reviewed before their listings appear publicly.</p>
          </form>
        )}
      </div>
    </div>
  );
}
