'use client';

import { bumpPublicData } from '@/lib/revalidate';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function BrokerStatusButtons({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const act = async (next: string) => {
    setBusy(true); setErr('');
    const { error } = await createSupabaseBrowserClient().rpc('admin_set_broker_status', { p_id: id, p_status: next, p_note: null });
    if (error) setErr('Could not update.'); else { bumpPublicData(); router.refresh(); }
    setBusy(false);
  };
  const btn = 'rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60';
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== 'approved' && <button disabled={busy} onClick={() => act('approved')} className={`${btn} bg-teal-700 text-white`}>Approve</button>}
      {status === 'pending' && <button disabled={busy} onClick={() => act('rejected')} className={`${btn} border border-slate-300 bg-white text-slate-800`}>Reject</button>}
      {status === 'approved' && <button disabled={busy} onClick={() => act('suspended')} className={`${btn} border border-red-300 bg-white text-red-700`}>Suspend</button>}
      {err && <span className="text-xs text-red-700">{err}</span>}
    </div>
  );
}
