'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { bumpPublicData } from '@/lib/revalidate';

export function BrokerListingButtons({ id, status, listing }: { id: string; status: string; listing: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = async (s: string) => {
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().rpc('admin_set_broker_listing', { p_id: id, p_status: s, p_until: null });
    if (error) { setErr('Could not update.'); setBusy(false); return; }
    bumpPublicData();
    if (s === 'comped') await createSupabaseBrowserClient().functions.invoke('homeverb-broker-email', { body: { kind: 'listed', id } }).catch(() => null);
    router.refresh();
    setBusy(false);
  };
  const btn = 'rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60';
  const on = listing === 'active' || listing === 'comped' || listing === 'past_due';
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!on && <button disabled={busy || status !== 'approved'} title={status !== 'approved' ? 'Approve the firm first' : undefined} onClick={() => set('comped')} className={`${btn} bg-teal-700 text-white`}>List (free)</button>}
      {on && <button disabled={busy} onClick={() => set('none')} className={`${btn} border border-slate-300 bg-white text-slate-800`}>Remove listing</button>}
      {err && <span className="text-xs text-red-700">{err}</span>}
    </div>
  );
}
